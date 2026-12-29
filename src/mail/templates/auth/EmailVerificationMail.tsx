/** @jsxRuntime automatic */
import { Section, Text } from "react-email";

import { EmailButton } from "#/mail/components/EmailButton";
import { EmailHeading } from "#/mail/components/EmailHeading";
import { EmailInfoCard } from "#/mail/components/EmailInfoCard";
import { EmailLayout } from "#/mail/components/EmailLayout";
import { EmailLink } from "#/mail/components/EmailLink";

export interface EmailVerificationMailProps {
  userName: string;
  verifyUrl: string;
  appName: string;
  supportMail: string;
  userAgent?: string;
  ipAddress?: string;
}

export default function EmailVerificationMail({
  userName,
  verifyUrl,
  appName,
  supportMail,
  userAgent,
  ipAddress,
}: EmailVerificationMailProps) {
  return (
    <EmailLayout
      appName={appName}
      previewText={"Confirm your email address"}
      supportMail={supportMail}
    >
      <EmailHeading>{"Confirm your email address"}</EmailHeading>
      <Text>{`Hi ${userName},`}</Text>
      <Text>{`Thanks for signing up to ${appName}. Confirm this is your email address to finish setting up your account.`}</Text>

      <Section className="my-6 text-center">
        <EmailButton href={verifyUrl}>{"Verify email"}</EmailButton>
      </Section>

      <Section className="my-6">
        <Text className="text-sm text-muted-foreground">
          {"If the button above doesn't work, use this link:"}
        </Text>
        <EmailLink href={verifyUrl}>{verifyUrl}</EmailLink>
      </Section>

      {/* Security Context Block */}
      {(userAgent || ipAddress) && (
        <EmailInfoCard>
          <Text className="m-0 mb-1 text-xs font-bold text-muted-foreground">
            {"Security details"}
          </Text>
          {ipAddress && (
            <Text className="m-0 text-xs text-muted-foreground">
              {"IP address"}: {ipAddress}
            </Text>
          )}
          {userAgent && (
            <Text className="m-0 text-xs text-muted-foreground">
              {"Device"}: {userAgent}
            </Text>
          )}
          <Text className="m-0 mt-1 text-xs text-muted-foreground">
            {"This link expires in 24 hours."}
          </Text>
        </EmailInfoCard>
      )}

      <Text className="mt-4 text-sm text-muted-foreground">
        {"If you didn't create this account, you can ignore this email."}
      </Text>
    </EmailLayout>
  );
}

EmailVerificationMail.PreviewProps = {
  userName: "John Doe",
  verifyUrl: "http://localhost:3000/api/auth/verify-email",
  appName: "App Name",
  supportMail: "help@app-name.com",
  ipAddress: "192.168.0.0",
  userAgent:
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/[IP_ADDRESS] Safari/537.36",
} satisfies EmailVerificationMailProps;
