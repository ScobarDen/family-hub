import type { ChangeEvent, ReactNode } from "react";

import { cn } from "../ui.lib.ts";

type FilePickProps = {
  className: string;
  "aria-label"?: string;
  "data-section"?: string;
  onPick: (files: Blob[]) => void;
  children: ReactNode;
};

// The input stays in the tab order, visually hidden, so a keyboard reaches the picker too.
export function FilePick({
  className,
  "aria-label": label,
  "data-section": section,
  onPick,
  children,
}: FilePickProps) {
  function pick(event: ChangeEvent<HTMLInputElement>) {
    onPick([...(event.target.files ?? [])]);
    event.target.value = "";
  }

  return (
    <label
      data-section={section}
      className={cn("cursor-pointer focus-within:ring-2 focus-within:ring-ring", className)}
    >
      {children}
      <input
        type="file"
        accept="image/*"
        multiple
        aria-label={label}
        className="sr-only"
        onChange={pick}
      />
    </label>
  );
}
