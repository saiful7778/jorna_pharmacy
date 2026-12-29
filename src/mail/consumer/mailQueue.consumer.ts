import * as Sentry from "@sentry/cloudflare";

import type { DatabaseType } from "#/db/clients/drizzle-client";
import { runWithOptionalRequestId } from "#/lib/request-context";
import type { Logger } from "#/logger/logger";

import { mailQueueEnvelopeSchema } from "../mailQueue.schema";
import { isStatusAdvance, statusesAtOrAbove } from "../mailStatus";
import { EmailService } from "../services/email.service";
import type { IMailTransport } from "../transport/mailTransport.types";

export interface MailQueueMessageLike {
  id: string;
  body: unknown;
  ack: () => void;
  retry: () => void;
}

export interface MailQueueBatchLike {
  queue: string;
  messages: ReadonlyArray<MailQueueMessageLike>;
}

export type MailProcessStatus = "sent" | "skipped" | "invalid";

export interface MailProcessResult {
  status: MailProcessStatus;
  emailId?: string;
  messageId?: string;
}

export class MailQueueProcessor {
  constructor(
    private readonly database: DatabaseType,
    private readonly transport: IMailTransport,
    private readonly logger: Logger
  ) {}

  async processMessage(body: unknown): Promise<MailProcessResult> {
    const parsed = mailQueueEnvelopeSchema.safeParse(body);

    if (!parsed.success) {
      this.logger.error("mail.queue.invalid_payload", {
        error: parsed.error,
        issuePaths: parsed.error.issues.map((issue) => issue.path.join(".")),
      });

      return { status: "invalid" };
    }

    const { emailId } = parsed.data;
    const emailService = new EmailService(this.database);

    const email = await emailService.getEmailById(emailId);

    if (!email) {
      this.logger.warn("mail.queue.email_not_found", { emailId });

      return { status: "invalid", emailId };
    }

    // Anything at or past `sent` means the provider already has this mail.
    const alreadySent = statusesAtOrAbove("sent").includes(email.status);

    if (alreadySent) {
      this.logger.info("mail.queue.already_sent", {
        emailId,
        status: email.status,
      });

      return { status: "skipped", emailId };
    }

    try {
      const options = await emailService.buildOutboundEmailOptions(emailId);
      const messageId = await this.transport.send(options);

      await emailService
        .advanceEmailStatus(emailId, "sent", { messageId })
        .catch((error: unknown) => {
          this.logger.error("mail.queue.status_update_failed", {
            emailId,
            error,
          });
        });

      this.logger.info("mail.queue.sent", { emailId, messageId });

      return { status: "sent", emailId, messageId };
    } catch (error) {
      // Only downgrade a mail that never reached the provider.
      if (isStatusAdvance(email.status, "failed")) {
        await emailService
          .updateEmailById(emailId, { status: "failed" })
          .catch(() => undefined);
      } else {
        this.logger.warn("mail.queue.failure_ignored_already_sent", {
          emailId,
          status: email.status,
        });
      }

      this.logger.error("mail.queue.send_failed", { emailId, error });

      throw error;
    }
  }

  async handleBatch(batch: MailQueueBatchLike): Promise<void> {
    for (const message of batch.messages) {
      const requestId = readRequestId(message.body);
      await runWithOptionalRequestId(requestId, async () => {
        try {
          await this.processMessage(message.body);
          message.ack();
        } catch (error) {
          this.logger.warn("mail.queue.retry", {
            messageId: message.id,
            error,
          });
          Sentry.captureException(error);
          message.retry();
        }
      });
    }
  }
}

function readRequestId(body: unknown): string | undefined {
  if (typeof body !== "object" || body === null || !("requestId" in body)) {
    return undefined;
  }

  const requestId = (body as { requestId?: unknown }).requestId;
  return typeof requestId === "string" && requestId.trim()
    ? requestId.trim().slice(0, 128)
    : undefined;
}
