import { cn } from "cn";
import { m } from "motion/react";
import type { MotionValue } from "motion/react";

type ScrollLineProps = { progress: MotionValue<number> };

/** Vertical line that fills as its list scrolls past. Place inside a `relative` list with a left/start border. */
export function ScrollLine({ progress }: ScrollLineProps) {
  return (
    <m.span
      aria-hidden
      style={{ scaleY: progress }}
      className="absolute inset-y-0 -inset-s-px w-px origin-top bg-brand"
    />
  );
}

type DrawXProps = { className?: string };

/** Horizontal line that draws once when scrolled into view (desktop process rows). */
export function DrawX({ className }: DrawXProps) {
  return (
    <m.span
      aria-hidden
      className={cn(
        "block h-px origin-left bg-linear-to-r from-brand to-border rtl:origin-right rtl:bg-linear-to-l",
        className
      )}
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={{ once: true, amount: 0.6 }}
      transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
    />
  );
}
