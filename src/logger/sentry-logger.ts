import * as Sentry from "@sentry/cloudflare";
import type { DestinationStream } from "pino";

import { parseLogLine } from "./logger.utils";

type SentryLogLevel = "trace" | "debug" | "info" | "warn" | "error" | "fatal";

const SENTRY_LEVELS = new Set<string>([
  "trace",
  "debug",
  "info",
  "warn",
  "error",
  "fatal",
]);

export const sentryLoggerDestination: DestinationStream = {
  write(line: string) {
    const entry = parseLogLine(line);
    if (!entry || typeof entry.event !== "string") return;

    const {
      level,
      event,
      service,
      time: _time,
      timestamp: _timestamp,
      ...context
    } = entry;
    const attributes =
      typeof service === "string" ? { service, ...context } : context;
    const severity =
      typeof level === "string" && SENTRY_LEVELS.has(level)
        ? (level as SentryLogLevel)
        : "info";

    Sentry.logger[severity](event, attributes);
  },
};
