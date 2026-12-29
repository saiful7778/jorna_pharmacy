import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

import { useRouterState } from "@tanstack/react-router";
import { m } from "motion/react";

import { ease } from "#/lib/motion";

type PageTransitionProps = { children: ReactNode };

/** Soft fade when the route changes. The first (server-rendered) load is not animated. */
export function PageTransition({ children }: PageTransitionProps) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const firstRef = useRef(true);
  useEffect(() => {
    firstRef.current = false;
  }, []);
  return (
    <m.div
      key={pathname}
      initial={firstRef.current ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease }}
    >
      {children}
    </m.div>
  );
}
