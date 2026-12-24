import type { ComponentProps } from "react";

import { cn } from "../ui.lib.ts";

export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden
      className={cn(
        "animate-shimmer rounded-detail bg-[linear-gradient(90deg,var(--skeleton)_25%,var(--skeleton-shine)_50%,var(--skeleton)_75%)] bg-size-[200%_100%] motion-reduce:animate-none",
        className,
      )}
      {...props}
    />
  );
}
