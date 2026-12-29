import { useEffect } from "react";

import * as Sentry from "@sentry/tanstackstart-react";
import { ErrorComponent } from "@tanstack/react-router";
import type { ErrorComponentProps } from "@tanstack/react-router";

export function RouteErrorComponent({ error }: ErrorComponentProps) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return <ErrorComponent error={error} />;
}
