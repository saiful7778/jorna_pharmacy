import { vi } from "vitest";

import type { Logger } from "./logger";

export function getLoggerMock(): Logger {
  return {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  };
}
