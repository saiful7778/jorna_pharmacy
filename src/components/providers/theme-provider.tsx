import type { ReactNode } from "react";
import { useSyncExternalStore } from "react";

import { ThemeContext } from "#/hooks/useTheme";
import type { Theme } from "#/hooks/useTheme";

// Self-contained so its source can be inlined before hydration without a runtime dependency.
// It is stringified into THEME_SCRIPT, so it must not reference any other module binding.
function applyTheme(theme: Theme) {
  const dark =
    theme === "dark" ||
    (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.classList.toggle("light", !dark);
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
}

// Applies the stored theme before paint; generated from applyTheme so the two cannot drift.
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark"&&t!=="system")t="system";(${applyTheme})(t)}catch(e){}})();`;

function storedTheme(): Theme {
  try {
    const t = localStorage.getItem("theme");
    if (t === "light" || t === "dark" || t === "system") return t;
  } catch {}
  return "system";
}

// The <html> class set by THEME_SCRIPT is the source of truth, so the first client
// render can adopt it without ever mismatching the server-rendered markup.
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const getDark = () => document.documentElement.classList.contains("dark");
const getServerDark = () => false;

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  const media = matchMedia("(prefers-color-scheme: dark)");
  const applyIfSystem = () => {
    if (storedTheme() === "system") applyTheme("system");
    emit();
  };
  media.addEventListener("change", applyIfSystem);
  return () => {
    listeners.delete(onChange);
    media.removeEventListener("change", applyIfSystem);
  };
}

type ThemeProviderProps = { children: ReactNode };

export function ThemeProvider({ children }: ThemeProviderProps) {
  const dark = useSyncExternalStore(subscribe, getDark, getServerDark);

  const setTheme = (next: Theme) => {
    try {
      localStorage.setItem("theme", next);
    } catch {}
    applyTheme(next);
    emit();
  };

  return <ThemeContext value={{ setTheme, dark }}>{children}</ThemeContext>;
}
