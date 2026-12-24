import { Switch as SwitchPrimitive } from "@base-ui/react/switch";

import { cn } from "../ui.lib.ts";

function Switch({ className, ...props }: SwitchPrimitive.Root.Props) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "relative inline-flex h-7 w-12 shrink-0 items-center rounded-pill border-frame border-input p-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 data-checked:bg-checked data-unchecked:bg-switch data-disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="block size-[calc(1.5rem-2*var(--frame-width))] rounded-pill border-frame bg-white shadow-knob motion-safe:transition-transform data-checked:translate-x-5"
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
