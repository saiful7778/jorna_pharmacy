import type { RefObject } from "react";

import { useScroll, useSpring } from "motion/react";
import type { MotionValue } from "motion/react";

/** Returns 0..1 as the element moves through the viewport; use it to drive a line. */
export function useDrawProgress(
  ref: RefObject<HTMLElement | null>
): MotionValue<number> {
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.85", "end 0.55"],
  });
  return useSpring(scrollYProgress, { stiffness: 120, damping: 26, mass: 0.4 });
}
