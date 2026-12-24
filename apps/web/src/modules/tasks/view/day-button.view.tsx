import { cn } from "@/modules/ui";

import type { DayCell } from "../calendar.lib.ts";

type DayButtonProps = { cell: DayCell; isSelected: boolean; onSelect: (date: string) => void };

export function DayButton({ cell, isSelected, onSelect }: DayButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      aria-current={cell.isToday ? "date" : undefined}
      aria-label={cell.label}
      className="group flex h-11 flex-col items-center justify-center"
      onClick={() => {
        onSelect(cell.date);
      }}
    >
      <span
        className={cn(
          "flex size-day items-center justify-center rounded-pill text-subhead transition-colors",
          !cell.isInMonth && "text-muted-foreground",
          cell.isToday && "font-semibold text-primary-text shadow-day-today",
          isSelected ? "bg-day-selected text-day-selected-foreground" : "group-active:bg-muted",
          isSelected && cell.isToday && "shadow-day-today-selected",
        )}
      >
        {cell.day}
      </span>
      <span
        aria-hidden
        className={cn(
          "mt-0.5 size-day-dot rounded-pill",
          cell.hasItems ? "bg-day-dot" : "bg-transparent",
        )}
      />
    </button>
  );
}
