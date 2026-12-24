import { CheckMark } from "./check-mark.view.tsx";

// For a row that is itself the toggle: the CheckButton's mark in the place and size of a plain icon.
export function CheckIcon({ isChecked }: { isChecked: boolean }) {
  return (
    <span className="grid size-7 shrink-0 place-items-center text-check">
      <CheckMark isTicked={isChecked} className="size-5" />
    </span>
  );
}
