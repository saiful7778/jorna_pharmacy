import { Moon, Sun } from "lucide-react";
import { AnimatePresence, m } from "motion/react";

import { Button } from "#/components/ui/button";
import { useTheme } from "#/hooks/useTheme";

export function ThemeToggle() {
  const { dark, setTheme } = useTheme();

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      onClick={() => setTheme(dark ? "light" : "dark")}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      className="size-11 rounded-full"
    >
      <AnimatePresence mode="wait" initial={false}>
        <m.span
          key={dark ? "sun" : "moon"}
          initial={{ rotate: -80, opacity: 0, scale: 0.6 }}
          animate={{ rotate: 0, opacity: 1, scale: 1 }}
          exit={{ rotate: 80, opacity: 0, scale: 0.6 }}
          transition={{ duration: 0.22 }}
          className="flex"
        >
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </m.span>
      </AnimatePresence>
    </Button>
  );
}
