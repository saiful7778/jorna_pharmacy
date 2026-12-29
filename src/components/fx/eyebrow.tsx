import type { ReactNode } from "react";

import { cn } from "cn";
import { m } from "motion/react";

import { stagger, viewportOnce } from "#/lib/motion";

type EyebrowProps = { children: ReactNode; className?: string };

/** Short line that grows in front of an eyebrow label. */
export function Eyebrow({ children, className }: EyebrowProps) {
  return (
    <m.p
      className={cn("eyebrow flex items-center gap-3", className)}
      initial="hidden"
      whileInView="show"
      viewport={viewportOnce}
      variants={stagger(0, 0)}
    >
      <m.span
        aria-hidden
        className="block h-px w-8 origin-left bg-brand rtl:origin-right"
        variants={{
          hidden: { scaleX: 0 },
          show: {
            scaleX: 1,
            transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] },
          },
        }}
      />
      <m.span
        variants={{
          hidden: { opacity: 0, x: -8 },
          show: { opacity: 1, x: 0, transition: { duration: 0.6, delay: 0.2 } },
        }}
      >
        {children}
      </m.span>
    </m.p>
  );
}
