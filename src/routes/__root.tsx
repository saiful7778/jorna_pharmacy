import { TanStackDevtools } from "@tanstack/react-devtools";
import type { QueryClient } from "@tanstack/react-query";
import { ReactQueryDevtoolsPanel } from "@tanstack/react-query-devtools";
import {
  createRootRouteWithContext,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { Toaster } from "react-hot-toast";

import { DevPanel } from "#/components/dev-panel";
import { MotionProvider } from "#/components/motion/provider";
import { TanstackQueryProvider } from "#/components/providers/tanstack-query-provider";
import {
  THEME_SCRIPT,
  ThemeProvider,
} from "#/components/providers/theme-provider";
import { PublicNotFound } from "#/components/shared/PublicNotFound";
import { DirectionProvider } from "#/components/ui/direction";
import { TooltipProvider } from "#/components/ui/tooltip";
import { requireSessions } from "#/features/auth/auth.functions";
import { globalMetadata } from "#/lib/build-metadata";
import type { NODE_ENV_TYPE } from "#/types";

import appCss from "../styles.css?url";

interface RouterContextProps {
  queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<RouterContextProps>()({
  beforeLoad: async () => {
    const result = await requireSessions();

    return {
      user: result?.user,
      session: result?.session,
      roles: result?.roles,
      permissions: result?.permissions,
    };
  },
  head: () =>
    globalMetadata(
      {},
      {
        links: [{ rel: "stylesheet", href: appCss }],
        scripts: [{ children: THEME_SCRIPT }],
      }
    ),
  shellComponent: RootComponent,
  notFoundComponent: PublicNotFound,
});

function RootComponent({ children }: { children: React.ReactNode }) {
  const { queryClient } = Route.useRouteContext();
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <head>
        <HeadContent />
        <noscript>
          <style>{`[style*="opacity"]{opacity:1!important;transform:none!important}`}</style>
        </noscript>
      </head>
      <body>
        <TanstackQueryProvider queryClient={queryClient}>
          <DirectionProvider direction="ltr">
            <MotionProvider>
              <ThemeProvider>
                <TooltipProvider>
                  <a
                    href="#main"
                    className="sr-only focus:not-sr-only focus:fixed focus:inset-s-4 focus:top-4 focus:z-60 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
                  >
                    Skip to content
                  </a>
                  {children}
                </TooltipProvider>
                <Toaster
                  position="top-center"
                  reverseOrder={true}
                  gutter={6}
                  toastOptions={{
                    duration: 3000,
                    removeDelay: 2000,
                    className: "__react-hot-toast",
                  }}
                />
              </ThemeProvider>
            </MotionProvider>
          </DirectionProvider>
          {import.meta.env.DEV && (
            <DevPanel
              currentEnv={import.meta.env.VITE_ENVIRONMENT as NODE_ENV_TYPE}
              envVars={Object.entries(import.meta.env)
                .filter(([k]) => k.startsWith("VITE_"))
                .map(([key, value]) => ({ key, value: value ?? "" }))}
            />
          )}
          <TanStackDevtools
            config={{
              position: "bottom-right",
            }}
            plugins={[
              {
                name: "Tanstack Router",
                render: <TanStackRouterDevtoolsPanel />,
              },
              {
                name: "Tanstack Query",
                render: <ReactQueryDevtoolsPanel />,
              },
            ]}
          />
        </TanstackQueryProvider>
        <Scripts />
      </body>
    </html>
  );
}
