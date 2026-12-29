import { and, eq, notInArray } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";

import type { DatabaseType } from "#/db/clients/drizzle-client";
import {
  EmailAttachmentTable,
  EmailRecipientTable,
  EmailTable,
} from "#/db/schemas";
import type {
  InsertEmailAttachment,
  InsertEmailRecipient,
  SelectEmail,
  UpdateEmail,
} from "#/db/schemas";
import type { EmailStatusEnumType } from "#/db/schemas/enums/zod-db-enums";

import { MailError } from "../mail.error";
import { statusesAtOrAbove } from "../mailStatus";
import type {
  MailAttachment,
  SendMailOption,
} from "../transport/mailTransport.types";

/** Recipient kinds persisted in {@link EmailRecipientTable}. */
type RecipientType = "from" | "to" | "cc" | "bcc" | "reply_to" | "received_for";

export interface RecipientInfo {
  email: string;
  name?: string;
}

export interface IEmailService {
  normalizeRecipient: (recipient: string) => RecipientInfo;
  normalizeRecipients: (
    recipients: string | Array<string> | null | undefined
  ) => Array<RecipientInfo>;
  extractPrimaryRecipient: (to: string | Array<string>) => RecipientInfo;
  buildOutboundEmailOptions: (emailId: string) => Promise<SendMailOption>;
  getEmailById: (
    id: string,
    database?: DatabaseType
  ) => Promise<SelectEmail | undefined>;
  advanceEmailStatus: (
    emailId: string,
    status: EmailStatusEnumType,
    params?: UpdateEmail,
    database?: DatabaseType
  ) => Promise<boolean>;
  updateEmailById: (
    id: string,
    params: UpdateEmail,
    database?: DatabaseType
  ) => Promise<void>;
}

export class EmailService implements IEmailService {
  constructor(private readonly database: DatabaseType) {}

  private resolveDB(database?: DatabaseType): DatabaseType {
    return database ?? this.database;
  }

  /**
   * Run a database operation and surface infrastructure failures as a
   * {@link MailError} so callers can handle them by code.
   */
  private async runDbOperation<T>(
    operation: () => PromiseLike<T>,
    metadata: Record<string, unknown>
  ): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      if (error instanceof MailError) throw error;

      throw new MailError(
        error instanceof Error
          ? error.message
          : "Mail database operation failed",
        "MAIL_PERSISTENCE_FAILED",
        500,
        metadata
      );
    }
  }

  public normalizeRecipient(recipient: string): RecipientInfo {
    const match = recipient.match(/^"?([^"]+)"?\s*<([^>]+)>$/);
    if (match) {
      const name = match[1]?.trim();
      const email = match[2]?.trim().toLowerCase();
      if (!email) {
        throw new MailError(
          "Failed to parse 'email'",
          "MAIL_RECIPIENT_INVALID",
          400,
          { recipient }
        );
      }
      return { name, email };
    }
    return { email: recipient.trim().toLowerCase() };
  }

  public normalizeRecipients(
    recipients: string | Array<string> | null | undefined
  ): Array<RecipientInfo> {
    if (!recipients) return [];
    if (Array.isArray(recipients)) {
      return recipients.map(this.normalizeRecipient);
    }
    return [this.normalizeRecipient(recipients)];
  }

  public extractPrimaryRecipient(to: string | Array<string>): RecipientInfo {
    const recipients = this.normalizeRecipients(to);
    const recipient = recipients[0];
    if (!recipient) {
      throw new MailError(
        "No valid recipient provided",
        "MAIL_RECIPIENT_INVALID",
        400,
        { to }
      );
    }
    return recipient;
  }

  public async createOutboundEmailRecord(
    params: {
      options: SendMailOption;
      threadId: string | undefined;
      /** Employee credited as the author of this reply. */
      sentBy?: string | null | undefined;
      status?: string;
    },
    database?: DatabaseType
  ): Promise<{ emailId: string; threadId: string | undefined }> {
    const db = this.resolveDB(database);
    const { options, threadId } = params;

    // D1 does not support interactive transactions (BEGIN/COMMIT). Generate the
    // id eagerly so child rows can reference it, then persist everything in an
    // atomic `db.batch()`.
    const emailId = crypto.randomUUID();

    const fromRecipient = this.normalizeRecipient(options.from);
    const recipients = this.normalizeRecipients(options.to);
    const ccRecipients = this.normalizeRecipients(options.cc);
    const bccRecipients = this.normalizeRecipients(options.bcc);
    const replyToRecipients = this.normalizeRecipients(options.replyTo);

    const recipientRows: Array<InsertEmailRecipient> = [
      {
        emailId,
        type: "from" as const,
        email: fromRecipient.email,
        name: fromRecipient.name,
      },
      ...recipients.map((r) => ({
        emailId,
        type: "to" as const,
        email: r.email,
        name: r.name,
      })),
      ...ccRecipients.map((r) => ({
        emailId,
        type: "cc" as const,
        email: r.email,
        name: r.name,
      })),
      ...bccRecipients.map((r) => ({
        emailId,
        type: "bcc" as const,
        email: r.email,
        name: r.name,
      })),
      ...replyToRecipients.map((r) => ({
        emailId,
        type: "reply_to" as const,
        email: r.email,
        name: r.name,
      })),
    ];

    const statements: [BatchItem<"sqlite">, ...Array<BatchItem<"sqlite">>] = [
      db.insert(EmailTable).values({
        id: emailId,
        threadId,
        sentBy: params.sentBy ?? options.sentBy,
        direction: "outbound",
        status: "queued",
        subject: options.subject,
        textBody: options.text,
        htmlBody: options.html,
        headers: options.headers,
      }),
    ];

    if (recipientRows.length > 0) {
      statements.push(db.insert(EmailRecipientTable).values(recipientRows));
    }

    if (options.attachments?.length) {
      statements.push(
        db.insert(EmailAttachmentTable).values(
          options.attachments.map(
            (a) =>
              ({
                emailId,
                filename: `${a.filename}`,
                contentType: `${a.contentType}`,
                contentId: a.contentId,
                url: a.path,
              }) satisfies InsertEmailAttachment
          )
        )
      );
    }

    await this.runDbOperation(() => db.batch(statements), { emailId });

    return { emailId, threadId };
  }

  /** Format a persisted recipient back into an RFC 5322 address. */
  private formatAddress(recipient: {
    email: string;
    name: string | null;
  }): string {
    return recipient.name
      ? `${recipient.name} <${recipient.email}>`
      : recipient.email;
  }

  /**
   * Rebuild the transport-neutral send options for an outbound email from its
   * persisted record. Used by the queue consumer to send a mail without
   * embedding its content in the queued message.
   */
  public async buildOutboundEmailOptions(
    emailId: string
  ): Promise<SendMailOption> {
    const [email] = await this.runDbOperation(
      () =>
        this.database
          .select({
            subject: EmailTable.subject,
            textBody: EmailTable.textBody,
            htmlBody: EmailTable.htmlBody,
            headers: EmailTable.headers,
          })
          .from(EmailTable)
          .where(eq(EmailTable.id, emailId))
          .limit(1),
      { emailId }
    );

    if (!email) {
      throw new MailError(
        `Outbound email not found: ${emailId}`,
        "MAIL_EMAIL_NOT_FOUND",
        404,
        { emailId }
      );
    }

    const [recipients, attachments] = await Promise.all([
      this.runDbOperation(
        () =>
          this.database
            .select()
            .from(EmailRecipientTable)
            .where(eq(EmailRecipientTable.emailId, emailId)),
        { emailId }
      ),
      this.runDbOperation(
        () =>
          this.database
            .select()
            .from(EmailAttachmentTable)
            .where(eq(EmailAttachmentTable.emailId, emailId)),
        { emailId }
      ),
    ]);

    const byType = (type: RecipientType) =>
      recipients
        .filter((r) => r.type === type)
        .map((r) => this.formatAddress(r));

    const from = byType("from")[0];
    if (!from) {
      throw new MailError(
        `Outbound email ${emailId} has no sender`,
        "MAIL_INVALID_PAYLOAD",
        422,
        { emailId }
      );
    }

    const to = byType("to");
    const cc = byType("cc");
    const bcc = byType("bcc");
    const replyTo = byType("reply_to");

    return {
      from,
      to,
      cc: cc.length > 0 ? cc : undefined,
      bcc: bcc.length > 0 ? bcc : undefined,
      replyTo: replyTo.length > 0 ? replyTo : undefined,
      subject: email.subject ?? "",
      text: email.textBody ?? undefined,
      html: email.htmlBody ?? undefined,
      headers: email.headers ?? undefined,
      attachments:
        attachments.length > 0
          ? attachments.map((a): MailAttachment => ({
              filename: a.filename,
              contentType: a.contentType,
              contentId: a.contentId ?? undefined,
              path: a.url ?? undefined,
            }))
          : undefined,
    };
  }

  public async getEmailById(
    id: string,
    database?: DatabaseType
  ): Promise<SelectEmail | undefined> {
    const db = this.resolveDB(database);

    const [email] = await this.runDbOperation(
      () => db.select().from(EmailTable).where(eq(EmailTable.id, id)).limit(1),
      { emailId: id }
    );

    return email;
  }

  public async advanceEmailStatus(
    emailId: string,
    status: EmailStatusEnumType,
    params: UpdateEmail = {},
    database?: DatabaseType
  ): Promise<boolean> {
    return this.advanceStatusWhere(
      eq(EmailTable.id, emailId),
      status,
      params,
      database
    );
  }

  private async advanceStatusWhere(
    match: SQL,
    status: EmailStatusEnumType,
    params: UpdateEmail,
    database?: DatabaseType
  ): Promise<boolean> {
    const db = this.resolveDB(database);
    // Current statuses this event must not overwrite: the target itself and
    // everything at or past it, which makes replays a no-op.
    const alreadyReached = statusesAtOrAbove(status);

    const changed = await this.runDbOperation(
      () =>
        db
          .update(EmailTable)
          .set({ ...params, status })
          .where(and(match, notInArray(EmailTable.status, alreadyReached)))
          .returning({ id: EmailTable.id }),
      { status }
    );

    return changed.length > 0;
  }

  public async updateEmailById(
    id: string,
    params: UpdateEmail,
    database?: DatabaseType
  ): Promise<void> {
    const db = this.resolveDB(database);

    await this.runDbOperation(
      () => db.update(EmailTable).set(params).where(eq(EmailTable.id, id)),
      { emailId: id }
    );
  }
}
