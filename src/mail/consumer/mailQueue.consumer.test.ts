import { captureException } from "@sentry/cloudflare";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { DatabaseType } from "#/db/clients/drizzle-client";
import { createLogger } from "#/logger/logger";

import { MailQueueProcessor } from "./mailQueue.consumer";

vi.mock("@sentry/cloudflare", () => ({
  captureException: vi.fn(),
}));

afterEach(() => {
  vi.restoreAllMocks();
});

function message(body: unknown) {
  return {
    id: "message-1",
    body,
    ack: vi.fn<() => void>(),
    retry: vi.fn<() => void>(),
  };
}

function processorWithFailingDatabase() {
  const database = {
    select: () => {
      throw new Error("db down");
    },
  } as unknown as DatabaseType;

  return new MailQueueProcessor(database, { send: vi.fn() }, createLogger());
}

describe("MailQueueProcessor.handleBatch", () => {
  it("acks invalid payloads without retrying them", async () => {
    const m = message({ requestId: "req-invalid" });
    const processor = processorWithFailingDatabase();
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    await processor.handleBatch({ queue: "mail-queue", messages: [m] });

    expect(m.ack).toHaveBeenCalledTimes(1);
    expect(m.retry).not.toHaveBeenCalled();
    expect(captureException).not.toHaveBeenCalled();
  });

  it("logs with the message requestId, reports, and retries failures", async () => {
    const m = message({
      version: 1,
      emailId: "00000000-0000-4000-8000-000000000001",
      isSystemMail: true,
      queuedAt: 1,
      requestId: "req-from-request",
    });
    const processor = processorWithFailingDatabase();
    const warnSpy = vi
      .spyOn(console, "warn")
      .mockImplementation(() => undefined);

    await processor.handleBatch({ queue: "mail-queue", messages: [m] });

    expect(m.ack).not.toHaveBeenCalled();
    expect(m.retry).toHaveBeenCalledTimes(1);
    expect(captureException).toHaveBeenCalledTimes(1);
    const entry = JSON.parse(warnSpy.mock.calls[0]?.[0] as string) as Record<
      string,
      unknown
    >;
    expect(entry.event).toBe("mail.queue.retry");
    expect(entry.requestId).toBe("req-from-request");
  });
});
