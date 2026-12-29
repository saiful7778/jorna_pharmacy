import { useEffect, useState } from "react";

import { useReducedMotion } from "motion/react";

/**
 * True when ambient (looping) motion should stay off: the visitor asked for reduced motion.
 * It is false during server rendering and the first client render, so both match.
 */
export function useCalm() {
  const reduce = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    queueMicrotask(() => setMounted(true));
  }, []);
  return mounted && Boolean(reduce);
}

/** True after hydration. Use it to start client-only effects. */
export function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    queueMicrotask(() => setMounted(true));
  }, []);
  return mounted;
}
