/** @jsxRuntime automatic */
import { Column, Row, Section, Text } from "react-email";

import { EmailButton } from "#/mail/components/EmailButton";
import { EmailHeading } from "#/mail/components/EmailHeading";
import { EmailInfoCard } from "#/mail/components/EmailInfoCard";
import { EmailLayout } from "#/mail/components/EmailLayout";

export interface RoleChangedMailProps {
  userName: string;
  appName: string;
  supportMail: string;
  oldRole: string;
  newRole: string;
  changedBy: string;
  permissionsUrl: string;
}

export default function RoleChangedMail({
  userName,
  appName,
  supportMail,
  oldRole,
  newRole,
  changedBy,
  permissionsUrl,
}: RoleChangedMailProps) {
  return (
    <EmailLayout
      appName={appName}
      previewText={"Your access has changed"}
      supportMail={supportMail}
    >
      <EmailHeading>{"Your access has changed"}</EmailHeading>
      <Text>{`Hi ${userName},`}</Text>
      <Text>{`Your role on ${appName} was changed by ${changedBy}.`}</Text>

      <EmailInfoCard>
        <Row>
          <Column>
            <Text className="m-0 mb-1 text-xs text-muted-foreground">
              {"Previous role"}
            </Text>
            <Text className="m-0 text-sm font-semibold text-muted-foreground line-through">
              {oldRole}
            </Text>
          </Column>
          <Column className="px-4">
            <Text className="m-0 text-sm">→</Text>
          </Column>
          <Column>
            <Text className="m-0 mb-1 text-xs text-muted-foreground">
              {"New role"}
            </Text>
            <Text className="m-0 text-sm font-semibold text-foreground">
              {newRole}
            </Text>
          </Column>
        </Row>
      </EmailInfoCard>

      <Section className="my-6 text-center">
        <EmailButton href={permissionsUrl}>{"View my permissions"}</EmailButton>
      </Section>

      <Text className="text-sm text-muted-foreground">
        {"If this wasn't expected, reply to this email."}
      </Text>
    </EmailLayout>
  );
}
RoleChangedMail.PreviewProps = {
  userName: "John Doe",
  appName: "App name",
  supportMail: "help@app-name.com",
  oldRole: "User",
  newRole: "System Admin",
  changedBy: "Super Admin",
  permissionsUrl: "https://localhost:3000/dashboard/permissions",
} satisfies RoleChangedMailProps;
