import { cn } from "cn";
import { m } from "motion/react";

import { useCalm } from "#/hooks/useCalm";

/** Three soft colour blobs that drift slowly behind the hero. Static when motion is reduced. */
export function Aurora() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-20 overflow-hidden"
    >
      <Blob
        className="inset-s-[8%] top-[12%] size-104 bg-brand/13"
        x={[0, 40, -20, 0]}
        y={[0, 30, 50, 0]}
        d={22}
      />
      <Blob
        className="inset-e-[6%] top-[38%] size-120 bg-sky-400/8 dark:bg-sky-300/6"
        x={[0, -50, 20, 0]}
        y={[0, -30, 20, 0]}
        d={28}
      />
      <Blob
        className="inset-s-[38%] bottom-[-8%] size-88 bg-emerald-400/9 dark:bg-emerald-300/6"
        x={[0, 30, -40, 0]}
        y={[0, -20, 10, 0]}
        d={25}
      />
    </div>
  );
}

type BlobProps = {
  className: string;
  x: Array<number>;
  y: Array<number>;
  d: number;
};

function Blob({ className, x, y, d }: BlobProps) {
  const calm = useCalm();
  return (
    <m.span
      aria-hidden
      className={cn("absolute rounded-full blur-3xl", className)}
      animate={calm ? undefined : { x, y, scale: [1, 1.15, 0.95, 1] }}
      transition={{ duration: d, repeat: Infinity, ease: "easeInOut" }}
    />
  );
}
