import type { ReactNode } from "react";

import { cn } from "cn";
import { m } from "motion/react";

import { rise, stagger, viewportOnce } from "#/lib/motion";

type RevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
};

/** Fades a block up once as it scrolls into view. `delay` is in milliseconds. */
export function Reveal({ children, className, delay = 0 }: RevealProps) {
  return (
    <m.div
      className={cn(className)}
      variants={rise}
      custom={delay / 1000}
      initial="hidden"
      whileInView="show"
      viewport={viewportOnce}
    >
      {children}
    </m.div>
  );
}

type RiseGroupProps = { children: ReactNode; className?: string };

/** Plays its children in sequence when the page mounts (used for page headers). */
export function RiseGroup({ children, className }: RiseGroupProps) {
  return (
    <m.div
      className={cn(className)}
      variants={stagger(0.1, 0.05)}
      initial="hidden"
      animate="show"
    >
      {children}
    </m.div>
  );
}

type RiseItemProps = {
  children: ReactNode;
  className?: string;
  as?: "div" | "h1" | "p" | "span";
};

export function RiseItem({ children, className, as = "div" }: RiseItemProps) {
  const Comp = m[as];
  return (
    <Comp className={cn(className)} variants={rise}>
      {children}
    </Comp>
  );
}
