import pino from "pino";

import {
  buildLogFields,
  parseLogLine,
  REDACTED,
  sanitizeLogValue,
} from "./logger.utils";

export type LogLevel = "fatal" | "error" | "warn" | "info" | "debug" | "trace";
export type ConfigurableLogLevel = LogLevel | "silent";
export type LogContext = Record<string, unknown>;

export interface Logger {
  info: (event: string, context?: LogContext) => void;
  warn: (event: string, context?: LogContext) => void;
  error: (event: string, context?: LogContext) => void;
}

export interface LoggerConfig {
  level?: ConfigurableLogLevel;
  destination?: pino.DestinationStream;
}

type EmittedLevel = "info" | "warn" | "error";

export { serializeError } from "./logger.utils";

export const consoleDestination: pino.DestinationStream = {
  write(line: string) {
    const trimmed = line.trimEnd();
    const level = parseLogLine(trimmed)?.level;

    if (level === "error") console.error(trimmed);
    else if (level === "warn") console.warn(trimmed);
    else console.info(trimmed);
  },
};

export function createLogger(
  scope: LogContext = {},
  config: LoggerConfig = {}
): Logger {
  const rootLogger = pino(
    {
      level: config.level ?? "info",
      messageKey: "event",
      timestamp: pino.stdTimeFunctions.isoTime,
      base: { service: "jorna-pharmacy" },
      formatters: {
        level: (label) => ({ level: label }),
      },
      redact: {
        paths: [
          "req.headers.authorization",
          "req.headers.cookie",
          "req.body.password",
          "req.body.token",
          'res.headers["set-cookie"]',
          "user.token",
        ],
        censor: REDACTED,
      },
    },
    config.destination ?? consoleDestination
  );

  const safeScope: LogContext = {};
  for (const [key, value] of Object.entries(scope)) {
    const sanitized = sanitizeLogValue(value);
    if (sanitized !== undefined) safeScope[key] = sanitized;
  }

  const instance =
    Object.keys(safeScope).length > 0
      ? rootLogger.child(safeScope)
      : rootLogger;

  const write = (level: EmittedLevel, event: string, context?: LogContext) => {
    instance[level](buildLogFields(context), event);
  };

  return {
    info: (event, context) => write("info", event, context),
    warn: (event, context) => write("warn", event, context),
    error: (event, context) => write("error", event, context),
  };
}
