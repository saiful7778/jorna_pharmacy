/** @jsxRuntime automatic */
import { Column, Row, Text } from "react-email";

import { EmailHeading } from "#/mail/components/EmailHeading";
import { EmailInfoCard } from "#/mail/components/EmailInfoCard";
import { EmailLayout } from "#/mail/components/EmailLayout";

export interface PasswordChangedMailProps {
  userName: string;
  appName: string;
  supportMail: string;
  changeTimestamp: string;
  ipAddress: string;
  deviceInfo: string; // e.g., "Chrome on Windows"
}

export default function PasswordChangedMail({
  userName,
  appName,
  supportMail,
  changeTimestamp,
  ipAddress,
  deviceInfo,
}: PasswordChangedMailProps) {
  return (
    <EmailLayout
      appName={appName}
      previewText={"Password updated"}
      supportMail={supportMail}
    >
      <EmailHeading>{"Password updated"}</EmailHeading>
      <Text>{`Hi ${userName},`}</Text>
      <Text>{`The password on your ${appName} account was just updated. If that was you, no action is needed.`}</Text>

      <EmailInfoCard>
        <Row className="mb-2">
          <Column className="text-xs text-muted-foreground">{"Time"}</Column>
          <Column className="text-right text-xs font-bold text-foreground">
            {changeTimestamp}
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

      <Text className="text-sm font-semibold text-destructive">
        {
          "If this wasn't you, your account may be compromised. Reply to this email right away."
        }
      </Text>
    </EmailLayout>
  );
}

PasswordChangedMail.PreviewProps = {
  userName: "John Doe",
  appName: "App name",
  supportMail: "help@app-name.com",
  changeTimestamp: "Oct 25, 2023 at 10:45 AM",
  ipAddress: "192.168.1.105",
  deviceInfo: "Chrome on Windows",
} satisfies PasswordChangedMailProps;
