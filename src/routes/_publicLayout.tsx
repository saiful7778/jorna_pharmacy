import { createFileRoute, Outlet } from "@tanstack/react-router";

import { BackToTop } from "#/components/fx/back-to-top";
import { PageTransition } from "#/components/motion/page-transition";

export const Route = createFileRoute("/_publicLayout")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <>
      <main id="main">
        <PageTransition>
          <Outlet />
        </PageTransition>
      </main>
      <BackToTop />
    </>
  );
}
