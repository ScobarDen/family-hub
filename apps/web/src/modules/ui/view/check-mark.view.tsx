import { cn } from "../ui.lib.ts";

type CheckMarkProps = { isTicked: boolean; isShown?: boolean; className?: string };

function iconClass(isShown: boolean): string {
  return cn(
    "col-start-1 row-start-1 size-6 transition-[opacity,scale,filter] duration-300 ease-swap",
    !isShown && "opacity-0 motion-safe:scale-25 motion-safe:blur-xs",
  );
}

// Lucide's Circle and CircleCheck with a square beside the circle: an Appearance shows one of the two.
// A rounded rect alone would do both, but it is antialiased differently and needs CSS `rx`.
export function CheckMark({ isTicked, isShown = true, className }: CheckMarkProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={cn(iconClass(isShown), className)}
    >
      <circle cx="12" cy="12" r="10" className={cn("check-round", isTicked && "check-fill")} />
      <rect
        x="2"
        y="2"
        width="20"
        height="20"
        className={cn("check-square", isTicked && "check-fill")}
      />
      {isTicked && <path d="m16 9-5.5 5.5L8 12" className="check-tick" />}
    </svg>
  );
}
