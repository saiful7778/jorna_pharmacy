import type { IMailTransport } from "./mailTransport.types";
import { WorkerMailerTransport } from "./workerMailer.transport";
import type { WorkerMailerTransportConfig } from "./workerMailer.transport";

export type MailTransportConfig = WorkerMailerTransportConfig;

/**
 * Build the mail transport.
 *
 * Gmail SMTP via worker-mailer is the only transport. Credentials come from
 * the Worker env passed in by the queue consumer, so importing this module
 * never validates them (the build and prerender have no secrets).
 */
export function createMailTransport(
  config: MailTransportConfig
): IMailTransport {
  return new WorkerMailerTransport(config);
}
