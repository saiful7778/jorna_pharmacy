import { describe, expect, it } from "vitest";

import {
  formatExpiryCountdown,
  getExpiryAlertThreshold,
  getExpiryState,
} from "./medicine.expiry";

/**
 * Fixed "now" built in local time so the assertions never depend on the wall
 * clock or on the machine timezone.
 */
const NOW = new Date(2026, 10, 22, 9, 0);

describe("getExpiryState", () => {
  it("reports no expiry for a missing expiry date", () => {
    expect(getExpiryState(null, NOW)).toBe("none");
    expect(getExpiryState(undefined, NOW)).toBe("none");
  });

  it("reports expired for a date in the past", () => {
    expect(getExpiryState(new Date(2026, 10, 21, 9, 0), NOW)).toBe("expired");
  });

  it("reports expiringSoon for a date inside the four month window", () => {
    expect(getExpiryState(new Date(2026, 11, 22), NOW)).toBe("expiringSoon");
  });

  it("treats a date exactly on the four month threshold as expiringSoon", () => {
    expect(getExpiryState(getExpiryAlertThreshold(NOW), NOW)).toBe(
      "expiringSoon"
    );
  });

  it("reports ok for a date after the four month window", () => {
    expect(getExpiryState(new Date(2027, 11, 22), NOW)).toBe("ok");
  });
});

describe("getExpiryAlertThreshold", () => {
  it("is four months after the reference date", () => {
    expect(getExpiryAlertThreshold(NOW)).toEqual(new Date(2027, 2, 22, 9, 0));
  });
});

describe("formatExpiryCountdown", () => {
  it("labels a past date as Expired", () => {
    expect(formatExpiryCountdown(new Date(2026, 9, 1), NOW)).toBe("Expired");
  });

  it("labels a date later today as Today", () => {
    expect(formatExpiryCountdown(new Date(2026, 10, 22, 20, 0), NOW)).toBe(
      "Today"
    );
  });

  it("counts remaining days under one month", () => {
    expect(formatExpiryCountdown(new Date(2026, 11, 2), NOW)).toBe("10d");
  });

  it("counts remaining months and days", () => {
    expect(formatExpiryCountdown(new Date(2027, 1, 3), NOW)).toBe("2m 13d");
  });

  it("omits the day part when it is zero", () => {
    expect(formatExpiryCountdown(new Date(2027, 0, 21), NOW)).toBe("2m");
  });
});
