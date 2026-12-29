import { logger } from "#/logger/logger";
import type { LoggerType } from "#/logger/logger";

import { env } from "./env";

export const log: LoggerType = logger({
  logLevel: env.LOG_LEVEL,
  serviceName: "app",
  isDev: env.ENVIRONMENT === "development",
});

export const authLog = log.child({ module: "auth" });
export const notificationLog = log.child({ module: "notification" });
export const mailLog = log.child({ module: "mail" });
export const queueLog = log.child({ module: "queue" });
