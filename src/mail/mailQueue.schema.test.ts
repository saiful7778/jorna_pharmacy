import { describe, expect, it } from "vitest";

import { mailQueueEnvelopeSchema } from "./mailQueue.schema";

const baseEnvelope = {
  version: 1,
  emailId: "00000000-0000-4000-8000-000000000001",
  isSystemMail: true,
  queuedAt: 1,
} as const;

describe("mailQueueEnvelopeSchema", () => {
  it("accepts older messages without a requestId", () => {
    expect(
      mailQueueEnvelopeSchema.parse(baseEnvelope).requestId
    ).toBeUndefined();
  });

  it("accepts a requestId when present", () => {
    expect(
      mailQueueEnvelopeSchema.parse({ ...baseEnvelope, requestId: " req-1 " })
        .requestId
    ).toBe("req-1");
  });
});
