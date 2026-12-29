/**
 * Attachment accepted by the transport.
 *
 * `content` may be a base64 string or raw bytes; `path` points at a hosted file
 * the transport fetches before sending.
 */
export interface MailAttachment {
  filename?: string | false | undefined;
  content?: string | Uint8Array | ArrayBuffer | undefined;
  contentType?: string | undefined;
  contentId?: string | undefined;
  path?: string | undefined;
}

/** Options for sending a single mail through the transport. */
export interface SendMailOption {
  from: string;
  to: string | Array<string>;
  cc?: string | Array<string> | undefined;
  bcc?: string | Array<string> | undefined;
  replyTo?: string | Array<string> | undefined;
  subject: string;
  text?: string | undefined;
  html?: string | undefined;
  headers?: Record<string, string> | undefined;
  attachments?: Array<MailAttachment> | undefined;

  /** Local thread this mail belongs to. Never sent to a provider. */
  threadId?: string | undefined;
  /**
   * Employee who authored this reply. Persisted on the email record only, so
   * it is never sent to a provider.
   */
  sentBy?: string | undefined;
  /** Threading: sent as the `In-Reply-To` header. */
  inReplyTo?: string | undefined;
  /** Threading: sent as the `References` header. */
  references?: Array<string> | undefined;
}

/** Implemented by the mail transport. Returns the provider message id. */
export interface IMailTransport {
  send: (options: SendMailOption) => Promise<string>;
}
