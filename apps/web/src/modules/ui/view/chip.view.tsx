import type { ComponentProps } from "react";

import { cn } from "../ui.lib.ts";

type ChipProps = ComponentProps<"button"> & { isSelected?: boolean };

// A file pick shaped as a chip takes the same classes as the chip itself.
export function chipClass(isSelected: boolean): string {
  return cn(
    "press-effect inline-flex min-h-8 max-w-full min-w-0 shrink-0 items-center gap-1.5 rounded-pill border-frame px-3.5 py-1.5 text-left text-sm wrap-anywhere font-medium shadow-chip transition-[color,background-color,box-shadow,scale,translate] duration-150 ease-out",
    isSelected
      ? "bg-foreground text-background"
      : "bg-[color-mix(in_oklch,var(--foreground)_7%,transparent)] text-foreground",
  );
}

export function Chip({ isSelected = false, className, ...props }: ChipProps) {
  const isRadio = props.role === "radio";

  return (
    <button
      type="button"
      aria-pressed={isRadio ? undefined : isSelected}
      aria-checked={isRadio ? isSelected : undefined}
      className={cn(chipClass(isSelected), className)}
      {...props}
    />
  );
}
