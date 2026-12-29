import type { ReactNode } from "react";

import { cn } from "cn";

import { Eyebrow } from "./fx/eyebrow";
import { WordReveal } from "./fx/word-reveal";
import { Reveal } from "./motion/reveal";

type SectionProps = {
  id?: string;
  eyebrow?: string;
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
};

export function Section({
  id,
  eyebrow,
  title,
  action,
  children,
  className,
}: SectionProps) {
  return (
    <section id={id} className={cn("py-16 sm:py-20", className)}>
      <div className="wrap">
        {(eyebrow || title || action) && (
          <Reveal className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              {eyebrow && <Eyebrow className="mb-3">{eyebrow}</Eyebrow>}
              {title && (
                <h2 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
                  {typeof title === "string" ? (
                    <WordReveal text={title} />
                  ) : (
                    title
                  )}
                </h2>
              )}
            </div>
            {action}
          </Reveal>
        )}
        {children}
      </div>
    </section>
  );
}
