import { createFileRoute, Outlet } from "@tanstack/react-router";

import { BackToTop } from "#/components/fx/back-to-top";
import { PageTransition } from "#/components/motion/page-transition";
import { DeveloperCredit } from "#/components/shared/DeveloperCredit";

export const Route = createFileRoute("/_publicLayout")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <div className="flex min-h-svh flex-col">
      <main id="main" className="flex-1">
        <PageTransition>
          <Outlet />
        </PageTransition>
      </main>
      <footer className="py-6">
        <DeveloperCredit />
      </footer>
      <BackToTop />
    </div>
  );
}
