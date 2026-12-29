import type { ComponentProps } from "react";

import { cn } from "cn";

export type TechLogoProps = ComponentProps<"span"> & {
  slug: string;
};

export function TechLogo({ slug, className, style, ...props }: TechLogoProps) {
  const url = `url(https://cdn.simpleicons.org/${slug})`;

  return (
    <span
      aria-hidden
      data-slot="tech-logo"
      className={cn("shrink-0 bg-current", className)}
      style={{
        mask: `${url} center/contain no-repeat`,
        WebkitMask: `${url} center/contain no-repeat`,
        ...style,
      }}
      {...props}
    />
  );
}
