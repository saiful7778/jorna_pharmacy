import { createContext, use } from "react";

export type Theme = "dark" | "light" | "system";

export const ThemeContext = createContext<{
  setTheme: (t: Theme) => void;
  dark: boolean;
}>({
  setTheme: () => {},
  dark: false,
});

export function useTheme() {
  return use(ThemeContext);
}
