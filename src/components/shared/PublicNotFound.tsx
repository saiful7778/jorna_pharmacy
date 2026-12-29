import { Link } from "@tanstack/react-router";

import { Button } from "#/components/ui/button";

import { DotGrid } from "../fx/dot-grid";

export function PublicNotFound() {
  return (
    <>
      <main
        id="main"
        className="relative isolate flex min-h-svh flex-col justify-center overflow-hidden pt-28 pb-16"
      >
        <DotGrid />
        <div className="wrap">
          <p className="eyebrow mb-4">404</p>
          <h1 className="max-w-xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            This page does not exist.
          </h1>
          <p className="mt-4 max-w-md text-muted-foreground text-pretty">
            The link may be old or mistyped.
          </p>
          <div className="mt-10">
            <Button
              variant="glow"
              size="lg"
              nativeButton={false}
              className="h-11 rounded-full px-6"
              render={<Link to="/" />}
            >
              Home
            </Button>
          </div>
        </div>
      </main>
    </>
  );
}
