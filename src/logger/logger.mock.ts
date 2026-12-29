import { vi } from "vitest";

import type { LoggerType } from "./logger";

export function getLoggerMock() {
  return {
    fatal: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    info: vi.fn(),
    debug: vi.fn(),
    trace: vi.fn(),
  } as unknown as LoggerType;
}
