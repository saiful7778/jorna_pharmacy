import { cn } from "cn";
import { m } from "motion/react";

import { stagger, viewportOnce, wordRise } from "#/lib/motion";

type WordRevealProps = {
  text: string;
  when?: "mount" | "view";
  delay?: number;
  className?: string;
};

/**
 * Reveals a heading word by word. Words (not letters) are animated so Arabic letters stay joined.
 * `when="mount"` plays on load (page headers); `when="view"` plays when scrolled into view.
 */
export function WordReveal({
  text,
  when = "view",
  delay = 0,
  className,
}: WordRevealProps) {
  const words = text.split(/\s+/);
  const trigger =
    when === "mount"
      ? { animate: "show" }
      : { whileInView: "show", viewport: viewportOnce };
  return (
    <m.span
      className={cn("inline", className)}
      variants={stagger(0.06, delay)}
      initial="hidden"
      {...trigger}
    >
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {words.map((w, i) => (
          <span
            // Words are static for a given `text`; index keeps duplicate words stable.
            // eslint-disable-next-line @eslint-react/no-array-index-key -- static split
            key={`${i}-${w}`}
            className="inline-block overflow-hidden pb-[0.18em] align-bottom"
          >
            <m.span variants={wordRise} className="inline-block">
              {w}
            </m.span>
            {i < words.length - 1 ? " " : ""}
          </span>
        ))}
      </span>
    </m.span>
  );
}
