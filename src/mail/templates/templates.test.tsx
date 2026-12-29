import type { ReactElement } from "react";

import { render } from "react-email";
import { describe, expect, it } from "vitest";

import {
  AccountLockedMail,
  EmailVerificationMail,
  NewDeviceLoginMail,
  NotificationMail,
  PasswordChangedMail,
  ResetPasswordMail,
  RoleChangedMail,
  SuspiciousLoginMail,
  WelcomeMail,
} from ".";

const base = {
  userName: "Jane",
  name: "Jane",
  appName: "Jorna Pharmacy",
  supportMail: "hi@example.com",
  subject: "Hello",
  message: "Message body",
};

const templates: Array<[string, () => ReactElement, { greets?: boolean }?]> = [
  ["welcome", () => <WelcomeMail {...base} dashboardUrl="/dashboard" />],
  ["verify", () => <EmailVerificationMail {...base} verifyUrl="/verify" />],
  ["reset", () => <ResetPasswordMail {...base} resetUrl="/reset" />],
  [
    "password changed",
    () => (
      <PasswordChangedMail
        {...base}
        changeTimestamp="now"
        ipAddress="1.1.1.1"
        deviceInfo="Browser"
      />
    ),
  ],
  [
    "new device",
    () => (
      <NewDeviceLoginMail
        {...base}
        loginTimestamp="now"
        deviceInfo="Phone"
        browser="Safari"
        ipAddress="1.1.1.1"
        approximateLocation="Dhaka"
        secureAccountUrl="/secure"
      />
    ),
  ],
  [
    "suspicious",
    () => (
      <SuspiciousLoginMail
        {...base}
        attemptTimestamp="now"
        ipAddress="1.1.1.1"
        location="Dhaka"
        deviceInfo="Phone"
        secureAccountUrl="/secure"
      />
    ),
  ],
  [
    "role changed",
    () => (
      <RoleChangedMail
        {...base}
        oldRole="user"
        newRole="admin"
        changedBy="Jane"
        permissionsUrl="/permissions"
      />
    ),
  ],
  [
    "account locked",
    () => (
      <AccountLockedMail
        {...base}
        lockTimestamp="now"
        failedAttempts={3}
        ipAddress="1.1.1.1"
        unlockUrl="/unlock"
      />
    ),
  ],
  [
    "notification",
    () => (
      <NotificationMail
        {...base}
        title="Export ready"
        category="System"
        level="Info"
      />
    ),
  ],
];

describe("mail templates", () => {
  for (const [name, element, { greets = true } = {}] of templates)
    it(`${name} renders`, async () => {
      const html = await render(element());

      if (greets) expect(html).toContain("Hi Jane,");
      expect(html).toContain('lang="en"');
      expect(html).toContain('dir="ltr"');
      expect(html).toContain("Jorna Pharmacy");
    });
});
