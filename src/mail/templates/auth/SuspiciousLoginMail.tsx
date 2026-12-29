/** @jsxRuntime automatic */
import { Column, Row, Section, Text } from "react-email";

import { EmailButton } from "#/mail/components/EmailButton";
import { EmailHeading } from "#/mail/components/EmailHeading";
import { EmailInfoCard } from "#/mail/components/EmailInfoCard";
import { EmailLayout } from "#/mail/components/EmailLayout";
import { EmailLink } from "#/mail/components/EmailLink";

export interface SuspiciousLoginMailProps {
  userName: string;
  appName: string;
  supportMail: string;
  attemptTimestamp: string;
  ipAddress: string;
  location: string; // e.g., "Lagos, Nigeria"
  deviceInfo: string;
  secureAccountUrl: string;
}

export default function SuspiciousLoginMail({
  userName,
  appName,
  supportMail,
  attemptTimestamp,
  ipAddress,
  location,
  deviceInfo,
  secureAccountUrl,
}: SuspiciousLoginMailProps) {
  return (
    <EmailLayout
      appName={appName}
      previewText={"Login attempt blocked"}
      supportMail={supportMail}
    >
      <EmailHeading>{"Login attempt blocked"}</EmailHeading>
      <Text>{`Hi ${userName},`}</Text>
      <Text>{`A sign-in attempt to your ${appName} account came from a device or location I didn't recognise, so it was blocked.`}</Text>

      <EmailInfoCard>
        <Row className="mb-2">
          <Column className="text-xs text-muted-foreground">
            {"Attempted on"}
          </Column>
          <Column className="text-right text-xs font-bold text-foreground">
            {attemptTimestamp}
          </Column>
        </Row>
        <Row className="mb-2">
          <Column className="text-xs text-muted-foreground">
            {"Location"}
          </Column>
          <Column className="text-right text-xs font-bold text-foreground">
            {location}
          </Column>
        </Row>
        <Row className="mb-2">
          <Column className="text-xs text-muted-foreground">{"Device"}</Column>
          <Column className="text-right text-xs font-bold text-foreground">
            {deviceInfo}
          </Column>
        </Row>
        <Row>
          <Column className="text-xs text-muted-foreground">
            {"IP address"}
          </Column>
          <Column className="text-right font-mono text-xs font-bold text-foreground">
            {ipAddress}
          </Column>
        </Row>
      </EmailInfoCard>

      <Text className="text-sm font-semibold text-foreground">
        {
          "Was this you? If so, ignore this email. If not, secure your account now."
        }
      </Text>

      <Section className="my-6 text-center">
        <EmailButton href={secureAccountUrl}>{"Secure my account"}</EmailButton>
      </Section>

      <Section className="my-6">
        <Text className="text-sm text-muted-foreground">
          {"If the button above doesn't work, use this link:"}
        </Text>
        <EmailLink href={secureAccountUrl}>{secureAccountUrl}</EmailLink>
      </Section>
    </EmailLayout>
  );
}

SuspiciousLoginMail.PreviewProps = {
  userName: "John Doe",
  appName: "App name",
  supportMail: "help@app-name.com",
  attemptTimestamp: "Oct 25, 2023 at 2:30 AM",
  ipAddress: "102.89.23.11",
  location: "Lagos, Nigeria",
  deviceInfo: "Firefox on Linux",
  secureAccountUrl: "http://localhost:3000/security/lock",
} satisfies SuspiciousLoginMailProps;
