import { consoleDestination, createLogger } from "#/logger/logger";
import type { LoggerConfig } from "#/logger/logger";
import { sentryLoggerDestination } from "#/logger/sentry-logger";

import { env } from "./env";

const config: LoggerConfig = {
  level: env.LOG_LEVEL,
  destination: {
    write(line) {
      consoleDestination.write(line);
      sentryLoggerDestination.write(line);
    },
  },
};

export const log = createLogger({}, config);
export const authLog = createLogger({ module: "auth" }, config);
export const notificationLog = createLogger({ module: "notification" }, config);
export const mailLog = createLogger({ module: "mail" }, config);
export const queueLog = createLogger({ module: "queue" }, config);
