import { cn } from "cn";

type DotGridProps = { className?: string };

export function DotGrid({ className }: DotGridProps) {
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 -z-20 opacity-20 bg-[radial-gradient(var(--brand)_1px,transparent_1px)] bg-size-[26px_26px] mask-[radial-gradient(70%_60%_at_50%_45%,#000,transparent)]",
        className
      )}
    />
  );
}
