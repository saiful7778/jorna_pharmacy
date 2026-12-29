/** @jsxRuntime automatic */
import { Section, Text } from "react-email";

import { EmailButton } from "#/mail/components/EmailButton";
import { EmailHeading } from "#/mail/components/EmailHeading";
import { EmailInfoCard } from "#/mail/components/EmailInfoCard";
import { EmailLayout } from "#/mail/components/EmailLayout";
import { EmailLink } from "#/mail/components/EmailLink";

export interface ResetPasswordMailProps {
  userName: string;
  resetUrl: string;
  appName: string;
  supportMail: string;
  ipAddress?: string;
}

export default function ResetPasswordMail({
  userName,
  resetUrl,
  appName,
  supportMail,
  ipAddress,
}: ResetPasswordMailProps) {
  return (
    <EmailLayout
      appName={appName}
      previewText={"Reset your password"}
      supportMail={supportMail}
    >
      <EmailHeading>{"Reset your password"}</EmailHeading>
      <Text>{`Hi ${userName},`}</Text>
      <Text>{`Someone asked to reset the password on your ${appName} account.`}</Text>

      <Section className="my-6 text-center">
        <EmailButton href={resetUrl}>{"Reset password"}</EmailButton>
      </Section>

      <Section className="my-6">
        <Text className="text-sm text-muted-foreground">
          {"If the button above doesn't work, use this link:"}
        </Text>
        <EmailLink href={resetUrl}>{resetUrl}</EmailLink>
      </Section>

      <Text className="mb-0 text-sm text-muted-foreground">
        {"For security, this link expires in 1 hour."}
      </Text>

      {ipAddress && (
        <EmailInfoCard>
          <Text className="m-0 text-xs text-muted-foreground">
            {`Request came from ${ipAddress}`}
          </Text>
        </EmailInfoCard>
      )}

      <Text className="mt-4 text-sm text-muted-foreground">
        {"If this wasn't you, secure your account now or reply to this email."}
      </Text>
    </EmailLayout>
  );
}

ResetPasswordMail.PreviewProps = {
  userName: "John Doe",
  resetUrl: "http://localhost:3000/api/auth/reset-password",
  appName: "App Name",
  supportMail: "help@app-name.com",
  ipAddress: "192.168.0.1",
} satisfies ResetPasswordMailProps;
