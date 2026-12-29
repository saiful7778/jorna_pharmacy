import type { Transition, Variants } from "motion/react";

/** One easing curve for the whole site: quick start, soft landing. */
export const ease = [0.22, 1, 0.36, 1] as const;

export const spring: Transition = {
  type: "spring",
  stiffness: 320,
  damping: 30,
  mass: 0.9,
};
export const softSpring: Transition = {
  type: "spring",
  stiffness: 140,
  damping: 22,
  mass: 1,
};

/** Fade up. Pass a delay (seconds) through the `custom` prop. */
export const rise: Variants = {
  hidden: { opacity: 0, y: 28 },
  show: (delay: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.8, ease, delay },
  }),
};

/** Container that staggers its direct motion children. */
export const stagger = (gap = 0.1, delayChildren = 0): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: gap, delayChildren } },
});

export const viewportOnce = {
  once: true,
  amount: 0.15,
  margin: "0px 0px -8% 0px",
} as const;

/** Mask-slide used for headings: each word rises out of its own clipped line. */
export const wordRise: Variants = {
  hidden: { y: "110%", opacity: 0 },
  show: { y: 0, opacity: 1, transition: { duration: 0.7, ease } },
};

/** Pop-in used for chips and badges. */
export const pop: Variants = {
  hidden: { opacity: 0, scale: 0.82, y: 6 },
  show: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { type: "spring", stiffness: 360, damping: 24 },
  },
};
