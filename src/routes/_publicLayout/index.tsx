import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Boxes,
  BuildingComplex,
  House,
  Landmark,
  Receipt,
  ShieldUser,
} from "lucide-react";

import { Reveal, RiseItem } from "#/components/motion/reveal";
import { PageHero } from "#/components/sections/page-hero";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import { APP_DESCRIPTION, APP_NAME, DEVELOPER, OWNER } from "#/constant";
import { pageMetadata } from "#/lib/build-metadata";
import { webPageJsonLD } from "#/lib/json-ld";

const FEATURES = [
  {
    icon: House,
    title: "Overview",
    body: "Sales, purchase and payment summaries with a sales trend chart.",
  },
  {
    icon: Boxes,
    title: "Inventory",
    body: "Medicines with low-stock and expiring-soon alerts.",
  },
  {
    icon: Receipt,
    title: "Sales & customers",
    body: "Sales records, customer accounts and payment tracking.",
  },
  {
    icon: BuildingComplex,
    title: "Suppliers",
    body: "Companies, purchases and supplier payment records.",
  },
  {
    icon: Landmark,
    title: "Finance",
    body: "Daily sale closings and expense records.",
  },
  {
    icon: ShieldUser,
    title: "Access control",
    body: "User accounts with roles and granular permissions.",
  },
] as const;

const STACK = [
  "TanStack Start",
  "React 19",
  "Cloudflare Workers",
  "Drizzle + D1",
  "Better Auth",
  "oRPC",
  "Tailwind CSS v4",
] as const;

export const Route = createFileRoute("/_publicLayout/")({
  head: ({ match }) =>
    pageMetadata({
      title: { absolute: `${APP_NAME} – Pharmacy Management` },
      description: APP_DESCRIPTION,
      alternates: { canonical: match.pathname },
      jsonLd: webPageJsonLD({
        pathname: match.pathname,
        name: APP_NAME,
        description: APP_DESCRIPTION,
      }),
    }),
  component: Home,
});

function Home() {
  const { user } = Route.useRouteContext();

  return (
    <>
      <PageHero
        title={APP_DESCRIPTION}
        summary="A private workspace for the Jorna Pharmacy team to manage medicines, customers, suppliers and daily finances in one place."
      >
        <RiseItem className="mt-8 flex flex-wrap items-center gap-3">
          <Button
            size="lg"
            className="h-11 rounded-full px-6"
            nativeButton={false}
            render={<Link to={user ? "/dashboard" : "/sign-in"} />}
          >
            {user ? "Open dashboard" : "Sign in"}
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="h-11 rounded-full px-6"
            nativeButton={false}
            render={<Link to="/" hash="features" />}
          >
            What's inside
          </Button>
        </RiseItem>
      </PageHero>

      <section
        id="features"
        aria-labelledby="features-heading"
        className="scroll-mt-8 border-t border-border py-16 sm:py-24"
      >
        <div className="wrap">
          <Reveal>
            <p className="eyebrow">What it does</p>
            <h2
              id="features-heading"
              className="mt-3 max-w-xl text-2xl font-semibold tracking-tight text-balance sm:text-3xl"
            >
              One place for day-to-day pharmacy work.
            </h2>
          </Reveal>
          <Reveal delay={80} className="mt-10">
            <div className="grid gap-px overflow-hidden rounded-xl bg-border ring-1 ring-foreground/10 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ icon: Icon, title, body }) => (
                <div key={title} className="bg-background p-6">
                  <Icon aria-hidden className="size-5 text-primary" />
                  <h3 className="mt-4 font-medium">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {body}
                  </p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      <section
        aria-labelledby="details-heading"
        className="border-t border-border py-16 sm:py-24"
      >
        <div className="wrap grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <Reveal>
            <div>
              <p className="eyebrow">Project details</p>
              <h2
                id="details-heading"
                className="mt-3 text-2xl font-semibold tracking-tight text-balance sm:text-3xl"
              >
                Built for {APP_NAME}.
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
                Full-stack TypeScript on Cloudflare Workers with a D1 database.
              </p>
            </div>
          </Reveal>
          <Reveal delay={100}>
            <dl className="divide-y divide-border border-y border-border text-sm">
              <div className="grid gap-1 py-4 sm:grid-cols-[8rem_1fr] sm:gap-4">
                <dt className="text-muted-foreground">Owner</dt>
                <dd>{OWNER.name}</dd>
              </div>
              <div className="grid gap-1 py-4 sm:grid-cols-[8rem_1fr] sm:gap-4">
                <dt className="text-muted-foreground">Developer</dt>
                <dd>
                  <a
                    href={DEVELOPER.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link"
                  >
                    {DEVELOPER.name}
                  </a>
                </dd>
              </div>
              <div className="grid gap-1 py-4 sm:grid-cols-[8rem_1fr] sm:gap-4">
                <dt className="text-muted-foreground">Access</dt>
                <dd>Private workspace for the pharmacy team</dd>
              </div>
              <div className="grid gap-1 py-4 sm:grid-cols-[8rem_1fr] sm:gap-4">
                <dt className="text-muted-foreground">Built with</dt>
                <dd className="flex flex-wrap gap-1.5">
                  {STACK.map((item) => (
                    <Badge key={item} variant="outline">
                      {item}
                    </Badge>
                  ))}
                </dd>
              </div>
            </dl>
          </Reveal>
        </div>
      </section>
    </>
  );
}
