import { Radio as RadioPrimitive } from "@base-ui/react/radio";
import type { ReactNode } from "react";

import { CheckMark } from "./check-mark.view.tsx";

type RadioCardProps = {
  value: string;
  label: string;
  isSelected: boolean;
  // What the option looks like, over its label; a screen reader skips it.
  preview: ReactNode;
};

export function RadioCard({ value, label, isSelected, preview }: RadioCardProps) {
  return (
    <RadioPrimitive.Root
      value={value}
      className="press press-flat flex min-w-0 cursor-pointer flex-col items-center gap-2 rounded-detail focus-visible:outline-2 focus-visible:outline-offset-4"
    >
      <span aria-hidden className="w-full">
        {preview}
      </span>
      <span className="text-center text-sm font-medium">{label}</span>
      <span className={isSelected ? "text-check-ticked" : "text-check"}>
        <CheckMark isTicked={isSelected} />
      </span>
    </RadioPrimitive.Root>
  );
}
