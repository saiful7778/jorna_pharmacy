import { env as runtimeEnv } from "cloudflare:workers";

import { APP_NAME } from "#/constant";
import { createMailFactory } from "#/mail";
import type { MailService } from "#/mail/services/mail.service";

import { getDb } from "./db.server";
import { env } from "./env";
import { getWorkerEnv } from "./worker-env";

let mail: MailService | undefined;
let queueBinding: Env["MAIL_QUEUE"] | undefined;

export function getMail(): MailService {
  const binding = getWorkerEnv()?.MAIL_QUEUE ?? runtimeEnv.MAIL_QUEUE;

  if (mail && queueBinding === binding) return mail;

  queueBinding = binding;
  mail = createMailFactory({
    database: getDb(),
    queue: binding,
    mailConfig: {
      appName: APP_NAME,
      supportMail: env.VITE_SUPPORT_MAIL,
      systemMail: env.VITE_SYSTEM_MAIL,
    },
  });

  return mail;
}
