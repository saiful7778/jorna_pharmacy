import { useState } from "react";

import { env } from "#/lib/env";
import { isTurnstileEnabled } from "#/lib/turnstile";

/**
 * Token state for one Turnstile widget.
 *
 * Tokens are single-use, so `reset` clears the token and remounts the widget
 * (via `widgetKey`) after every submit attempt.
 */
export function useTurnstile() {
  const [token, setToken] = useState<string>();
  const [widgetKey, setWidgetKey] = useState(0);

  const enabled = isTurnstileEnabled(
    env.VITE_TURNSTILE_SITE_KEY,
    env.VITE_ENVIRONMENT
  );

  const reset = () => {
    setToken(undefined);
    setWidgetKey((key) => key + 1);
  };

  return { enabled, token, setToken, widgetKey, reset };
}
