type TurnstileOptions = {
  sitekey: string;
  action?: string;
  language?: string;
  callback: (token: string) => void;
  "expired-callback"?: () => void;
  "error-callback"?: () => void;
};

type TurnstileApi = {
  render: (container: HTMLElement, options: TurnstileOptions) => string;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT_URL =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

let scriptPromise: Promise<void> | undefined;

/** Turnstile is skipped in development so local forms need no challenge. */
export function isTurnstileEnabled(
  siteKey: string | undefined,
  environment: string
): boolean {
  return Boolean(siteKey) && environment !== "development";
}

/** Load the Turnstile script once per page; concurrent callers share it. */
export function loadTurnstileScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();

  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = undefined;
      reject(new Error("Failed to load Cloudflare Turnstile"));
    };
    document.head.appendChild(script);
  });

  return scriptPromise;
}

export interface TurnstileVerifyResult {
  success?: boolean;
  action?: string;
  hostname?: string;
}

/**
 * A token only counts when Cloudflare solved it for the expected action on one
 * of our own hostnames: the secret alone would accept any widget or domain.
 */
export function isTrustedTurnstileResult(
  result: TurnstileVerifyResult,
  expectedAction: string,
  expectedHostnames: ReadonlySet<string>
): boolean {
  return (
    result.success === true &&
    result.action === expectedAction &&
    typeof result.hostname === "string" &&
    expectedHostnames.has(result.hostname)
  );
}

export function expectedTurnstileHostnames(
  origins: Array<string>,
  isLocal: boolean
): Array<string> {
  const hostnames = origins.map((origin) => new URL(origin).hostname);

  if (isLocal) {
    hostnames.push("localhost", "127.0.0.1");
  }

  return [...new Set(hostnames)];
}
