import type { MailServiceConfig } from "./mail.types";
import { MailService } from "./services/mail.service";

export function createMailFactory(config: MailServiceConfig): MailService {
  return new MailService(config);
}
