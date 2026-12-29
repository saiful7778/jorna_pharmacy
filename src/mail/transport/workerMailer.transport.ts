import { WorkerMailer } from "worker-mailer";
import type { EmailOptions, User } from "worker-mailer";

import { MailError } from "../mail.error";
import type {
  IMailTransport,
  MailAttachment,
  SendMailOption,
} from "./mailTransport.types";
import { buildThreadHeaders } from "./threadHeaders";

const GMAIL_SMTP = {
  host: "smtp.gmail.com",
  port: 587,
  secure: false,
  startTls: true,
  authType: ["plain", "login"] as Array<"plain" | "login">,
};

export interface WorkerMailerTransportConfig {
  user: string;
  pass: string;
}

function parseAddress(address: string): User {
  const match = address.match(/^"?([^"<]*)"?\s*<([^>]+)>$/);
  if (!match) return { email: address.trim() };

  const name = match[1]?.trim();
  const email = match[2]?.trim() ?? address.trim();
  return name ? { name, email } : { email };
}

function toBase64(content: string | Uint8Array | ArrayBuffer): string {
  const bytes =
    typeof content === "string"
      ? new TextEncoder().encode(content)
      : content instanceof ArrayBuffer
        ? new Uint8Array(content)
        : content;

  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

async function toAttachments(
  attachments?: Array<MailAttachment>
): Promise<EmailOptions["attachments"]> {
  if (!attachments?.length) return undefined;

  const result: NonNullable<EmailOptions["attachments"]> = [];

  for (const attachment of attachments) {
    let base64 =
      typeof attachment.content === "string" ? attachment.content : undefined;

    if (!base64 && attachment.content) {
      base64 = toBase64(attachment.content);
    }

    if (!base64 && attachment.path) {
      const response = await fetch(attachment.path);
      if (!response.ok) {
        throw new MailError(
          `Could not fetch attachment ${attachment.path}`,
          "MAIL_TRANSPORT_FAILED"
        );
      }
      base64 = toBase64(await response.arrayBuffer());
    }

    if (!base64) continue;

    result.push({
      filename:
        typeof attachment.filename === "string" && attachment.filename
          ? attachment.filename
          : "attachment",
      content: base64,
      ...(attachment.contentType && { mimeType: attachment.contentType }),
    });
  }

  return result.length > 0 ? result : undefined;
}

export class WorkerMailerTransport implements IMailTransport {
  private readonly config: WorkerMailerTransportConfig;

  constructor(config: WorkerMailerTransportConfig) {
    this.config = config;
  }

  public async send(options: SendMailOption): Promise<string> {
    if (!options.html && !options.text) {
      throw new MailError(
        "Either 'html' or 'text' must be provided.",
        "MAIL_INVALID_PAYLOAD",
        400
      );
    }

    const from = parseAddress(options.from);
    const domain = from.email.split("@").pop() ?? "localhost";
    const messageId = `<${crypto.randomUUID()}@${domain}>`;
    const headers = {
      ...buildThreadHeaders(options),
      "Message-ID": messageId,
    };

    try {
      await WorkerMailer.send(
        {
          ...GMAIL_SMTP,
          credentials: {
            username: this.config.user,
            password: this.config.pass,
          },
        },
        {
          from,
          to: options.to,
          ...(options.cc !== undefined && { cc: options.cc }),
          ...(options.bcc !== undefined && { bcc: options.bcc }),
          ...(options.replyTo !== undefined && {
            reply: parseAddress(
              Array.isArray(options.replyTo)
                ? (options.replyTo[0] ?? from.email)
                : options.replyTo
            ),
          }),
          subject: options.subject,
          ...(options.text !== undefined && { text: options.text }),
          ...(options.html !== undefined && { html: options.html }),
          headers,
          ...(options.attachments?.length && {
            attachments: await toAttachments(options.attachments),
          }),
        }
      );

      return messageId;
    } catch (error) {
      if (error instanceof MailError) throw error;

      throw new MailError(
        error instanceof Error ? error.message : "Unknown error occurred",
        "MAIL_TRANSPORT_FAILED"
      );
    }
  }
}
