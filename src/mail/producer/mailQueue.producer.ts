import type { DatabaseType } from "#/db/clients/drizzle-client";
import { getRequestId } from "#/lib/request-context";

import type { QueueMailResult } from "../mail.types";
import { mailQueueEnvelopeSchema } from "../mailQueue.schema";
import type {
  MailQueueEnvelope,
  MailQueueEnvelopeInput,
} from "../mailQueue.schema";
import { EmailService } from "../services/email.service";
import { EmailThreadService } from "../services/emailThread.service";
import type { SendMailOption } from "../transport/mailTransport.types";

/**
 * The subset of the Cloudflare `MAIL_QUEUE` binding this service writes to.
 *
 * Taking the binding type directly means callers pass `env.MAIL_QUEUE` with no
 * adapter, and the envelope stays the message body type end to end.
 */
export type MailQueueProducer = Pick<Queue<MailQueueEnvelope>, "send">;

export interface IQueueMailService {
  sendMail: (
    options: SendMailOption,
    isSystemMail?: boolean
  ) => Promise<QueueMailResult>;
}

export interface QueueMailServiceConfig {
  database: DatabaseType;
  queue: MailQueueProducer;
}

export class QueueMailService implements IQueueMailService {
  private readonly queue: MailQueueProducer;
  private readonly emailService: EmailService;
  private readonly emailThreadService: EmailThreadService;

  constructor(config: QueueMailServiceConfig) {
    this.queue = config.queue;
    this.emailService = new EmailService(config.database);
    this.emailThreadService = new EmailThreadService(config.database);
  }

  private async enqueueMailJob(input: MailQueueEnvelopeInput): Promise<void> {
    const envelope = mailQueueEnvelopeSchema.parse(input);
    await this.queue.send(envelope);
  }

  public async sendMail(
    options: SendMailOption,
    isSystemMail = true
  ): Promise<QueueMailResult> {
    let emailId: string | undefined;

    try {
      const primaryRecipient = this.emailService.extractPrimaryRecipient(
        options.to
      );

      const threadId = await this.emailThreadService.findOrCreateThread({
        threadId: options.threadId,
        participantEmail: primaryRecipient.email,
        participantName: primaryRecipient.name,
        subject: `Re: ${options.subject}`,
      });

      const created = await this.emailService.createOutboundEmailRecord({
        options,
        threadId,
        sentBy: options.sentBy,
      });
      emailId = created.emailId;

      await this.enqueueMailJob({
        emailId,
        threadId,
        isSystemMail,
        queuedAt: Date.now(),
        requestId: getRequestId(),
      });

      return { success: true, emailId, threadId };
    } catch (error) {
      if (emailId) {
        await this.emailService
          .updateEmailById(emailId, { status: "failed" })
          .catch(() => undefined);
      }

      return {
        success: false,
        emailId,
        error: error instanceof Error ? error.message : "Unknown mail error",
      };
    }
  }
}
