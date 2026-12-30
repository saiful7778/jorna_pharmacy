import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { DeveloperCredit } from "#/components/shared/DeveloperCredit";
import { SiteLogo } from "#/components/SiteLogo";
import { DEFAULT_AUTH_PATH } from "#/constant";
import { privatePageMetadata } from "#/lib/build-metadata";

export const Route = createFileRoute("/_authLayout")({
  beforeLoad: ({ context }) => {
    if (context.session && context.user) {
      throw redirect({ to: DEFAULT_AUTH_PATH, replace: true });
    }
  },
  head: () => privatePageMetadata({ title: "Authentication" }),
  component: AuthLayout,
});

function AuthLayout() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <SiteLogo />
        <div>
          <Outlet />
        </div>
      </div>
      <DeveloperCredit />
    </div>
  );
}
