/** @jsxRuntime automatic */
import { Column, Row, Section, Text } from "react-email";

import { EmailButton } from "#/mail/components/EmailButton";
import { EmailHeading } from "#/mail/components/EmailHeading";
import { EmailInfoCard } from "#/mail/components/EmailInfoCard";
import { EmailLayout } from "#/mail/components/EmailLayout";
import { EmailLink } from "#/mail/components/EmailLink";

export interface AccountLockedMailProps {
  userName: string;
  appName: string;
  supportMail: string;
  lockTimestamp: string;
  failedAttempts: number;
  ipAddress: string;
  unlockUrl: string;
}

export default function AccountLockedMail({
  userName,
  appName,
  supportMail,
  lockTimestamp,
  failedAttempts,
  ipAddress,
  unlockUrl,
}: AccountLockedMailProps) {
  return (
    <EmailLayout
      appName={appName}
      previewText={"Your account is locked"}
      supportMail={supportMail}
    >
      <EmailHeading>{"Your account is locked"}</EmailHeading>
      <Text>{`Hi ${userName},`}</Text>
      <Text>
        {`To keep your account safe, sign-in is locked after ${String(failedAttempts)} failed login attempts. Nobody can get in while it is locked.`}
      </Text>

      <EmailInfoCard>
        <Row className="mb-2">
          <Column className="text-xs text-muted-foreground">
            {"Locked on"}
          </Column>
          <Column className="text-right text-xs font-bold text-foreground">
            {lockTimestamp}
          </Column>
        </Row>
        <Row>
          <Column className="text-xs text-muted-foreground">
            {"Sign-in IP address"}
          </Column>
          <Column className="text-right font-mono text-xs font-bold text-foreground">
            {ipAddress}
          </Column>
        </Row>
      </EmailInfoCard>

      <Text>
        {"Verify your identity and set a new password to get back in."}
      </Text>

      <Section className="my-6 text-center">
        <EmailButton href={unlockUrl}>{"Unlock my account"}</EmailButton>
      </Section>

      <Section className="my-6">
        <Text className="text-sm text-muted-foreground">
          {"If the button above doesn't work, use this link:"}
        </Text>
        <EmailLink href={unlockUrl}>{unlockUrl}</EmailLink>
      </Section>

      <Text className="mt-4 text-sm text-muted-foreground">
        {"Still locked out? Reply to this email."}
      </Text>
    </EmailLayout>
  );
}

AccountLockedMail.PreviewProps = {
  userName: "John Doe",
  appName: "App name",
  supportMail: "help@app-name.com",
  lockTimestamp: "Oct 25, 2023 at 11:00 AM",
  failedAttempts: 5,
  ipAddress: "203.0.113.42",
  unlockUrl: "http://localhost:3000/dashboard",
} satisfies AccountLockedMailProps;
