import { afterEach, describe, expect, it, vi } from "vitest";

import { runWithRequestId } from "#/lib/request-context";

import { createLogger } from "./logger";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("logger", () => {
  it("writes one JSON object with the active requestId and redacts sensitive fields", () => {
    const spy = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const log = createLogger();

    runWithRequestId("req-123", () => {
      log.info("mail.sent", {
        emailId: "email-1",
        status: "sent",
        email: "person@example.com",
        token: "secret-token",
        note: "contact person@example.com with Bearer abc.def",
      });
    });

    expect(spy).toHaveBeenCalledTimes(1);
    const entry = JSON.parse(spy.mock.calls[0]?.[0] as string) as Record<
      string,
      unknown
    >;

    expect(entry.level).toBe("info");
    expect(entry.event).toBe("mail.sent");
    expect(entry.requestId).toBe("req-123");
    expect(entry.emailId).toBe("email-1");
    expect(entry.status).toBe("sent");
    expect(entry.email).toBe("[REDACTED]");
    expect(entry.token).toBe("[REDACTED]");
    expect(entry.note).toBe("contact [REDACTED_EMAIL] with Bearer [REDACTED]");
  });

  it("records only the sanitized error name and message", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const log = createLogger();
    const error = new Error("failed for person@example.com using Bearer abc");

    runWithRequestId("req-err", () => {
      log.error("mail.send_failed", { error });
    });

    const entry = JSON.parse(spy.mock.calls[0]?.[0] as string) as Record<
      string,
      unknown
    >;

    expect(entry.level).toBe("error");
    expect(entry.event).toBe("mail.send_failed");
    expect(entry.requestId).toBe("req-err");
    expect(entry.errorName).toBe("Error");
    expect(entry.errorMessage).toBe(
      "failed for [REDACTED_EMAIL] using Bearer [REDACTED]"
    );
    expect(entry.stack).toBeUndefined();
  });
});
