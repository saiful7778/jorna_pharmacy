import type { ReactNode } from "react";

import { domMax, LazyMotion, MotionConfig } from "motion/react";

import { ease } from "#/lib/motion";

type MotionProviderProps = { children: ReactNode };

/** Loads motion once and respects the visitor's reduced-motion setting (transforms off, fades kept). */
export function MotionProvider({ children }: MotionProviderProps) {
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user" transition={{ ease }}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}
