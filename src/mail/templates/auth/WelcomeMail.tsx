/** @jsxRuntime automatic */
import { Section, Text } from "react-email";

import { EmailButton } from "#/mail/components/EmailButton";
import { EmailHeading } from "#/mail/components/EmailHeading";
import { EmailLayout } from "#/mail/components/EmailLayout";
import { EmailLink } from "#/mail/components/EmailLink";

export interface WelcomeMailProps {
  userName: string;
  appName: string;
  supportMail: string;
  dashboardUrl: string;
}

export default function WelcomeMail({
  userName,
  appName,
  supportMail,
  dashboardUrl,
}: WelcomeMailProps) {
  return (
    <EmailLayout
      appName={appName}
      previewText={"Welcome aboard"}
      supportMail={supportMail}
    >
      <EmailHeading>{"Welcome aboard"}</EmailHeading>

      <Text>{`Hi ${userName},`}</Text>

      <Text>
        {"Your account is ready. Have a look around whenever you like."}
      </Text>

      <Section className="my-6 text-center">
        <EmailButton href={dashboardUrl}>{"Go to dashboard"}</EmailButton>
      </Section>

      <Section className="my-6">
        <Text className="text-sm text-muted-foreground">
          {"If the button above doesn't work, use this link:"}
        </Text>
        <EmailLink href={dashboardUrl}>{dashboardUrl}</EmailLink>
      </Section>
    </EmailLayout>
  );
}

WelcomeMail.PreviewProps = {
  userName: "Jane Smith",
  appName: "App name",
  supportMail: "help@app-name.com",
  dashboardUrl: "http://localhost:3000/dashboard",
} satisfies WelcomeMailProps;
