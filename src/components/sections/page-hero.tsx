import { DotGrid } from "#/components/fx/dot-grid";
import { RiseGroup, RiseItem } from "#/components/motion/reveal";

type PageHeroProps = {
  title: string;
  summary: string;
  children?: React.ReactNode;
};

/** Shared subpage header: one heading, one next step. */
export function PageHero({ title, summary, children }: PageHeroProps) {
  return (
    <section className="relative isolate flex min-h-[50svh] items-center overflow-hidden py-20">
      <DotGrid />

      <RiseGroup className="wrap">
        <RiseItem as="p" className="eyebrow">
          Jorna Pharmacy
        </RiseItem>
        <RiseItem
          as="h1"
          className="mt-5 max-w-4xl text-4xl font-semibold tracking-tight text-balance sm:text-6xl"
        >
          {title}
        </RiseItem>
        <RiseItem
          as="p"
          className="mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground text-pretty sm:text-lg"
        >
          {summary}
        </RiseItem>
        {children}
      </RiseGroup>
    </section>
  );
}
