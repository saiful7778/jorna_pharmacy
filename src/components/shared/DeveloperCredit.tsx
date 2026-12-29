import { DEVELOPER } from "#/constant";

export function DeveloperCredit({ className }: { className?: string }) {
  return (
    <p className={className ?? "text-center text-xs text-muted-foreground"}>
      Developed by{" "}
      <a
        href={DEVELOPER.website}
        target="_blank"
        rel="noopener noreferrer"
        className="underline underline-offset-4 hover:text-foreground"
      >
        {DEVELOPER.name}
      </a>
    </p>
  );
}
