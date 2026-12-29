import * as Sentry from "@sentry/cloudflare";
import { afterEach, describe, expect, it, vi } from "vitest";

import { sentryLoggerDestination } from "./sentry-logger";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("sentryLoggerDestination", () => {
  it("maps a pino line to the matching Sentry logger level and attributes", () => {
    const warn = vi
      .spyOn(Sentry.logger, "warn")
      .mockImplementation(() => undefined);
    const line = JSON.stringify({
      level: "warn",
      time: "2026-01-01T00:00:00.000Z",
      service: "jorna-pharmacy",
      event: "mail.queue.retry",
      requestId: "req-1",
      errorName: "Error",
    });

    sentryLoggerDestination.write(line);

    expect(warn).toHaveBeenCalledWith("mail.queue.retry", {
      service: "jorna-pharmacy",
      requestId: "req-1",
      errorName: "Error",
    });
  });
});
