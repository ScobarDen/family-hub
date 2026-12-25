import { CheckMark } from "./check-mark.view.tsx";

// The checkbox as a plain row icon, for a row that is itself the toggle.
export function CheckIcon({ isTicked }: { isTicked: boolean }) {
  return (
    <span className="flex size-7 shrink-0 items-center justify-center text-check">
      <CheckMark isTicked={isTicked} className="size-5" />
    </span>
  );
}
