import { useState } from "react";

import { ArrowUp } from "lucide-react";
import {
  AnimatePresence,
  m,
  useMotionValueEvent,
  useScroll,
} from "motion/react";

const SHOW_AFTER = 400;

/** Floating button that scrolls back to the top once the page has scrolled down. */
export function BackToTop() {
  const { scrollY } = useScroll();
  const [visible, setVisible] = useState(false);

  useMotionValueEvent(scrollY, "change", (y) => {
    setVisible(y > SHOW_AFTER);
  });

  return (
    <AnimatePresence>
      {visible && (
        <m.button
          type="button"
          aria-label={"Back to top"}
          onClick={() =>
            window.scrollTo({
              top: 0,
              behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
                .matches
                ? "auto"
                : "smooth",
            })
          }
          initial={{ opacity: 0, scale: 0.8, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.8, y: 8 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="fixed end-4 bottom-4 z-50 flex size-11 items-center justify-center rounded-full border bg-card/70 text-foreground shadow-sm backdrop-blur-md outline-none transition-colors hover:bg-brand hover:text-brand-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <ArrowUp size={18} strokeWidth={1.75} />
        </m.button>
      )}
    </AnimatePresence>
  );
}
