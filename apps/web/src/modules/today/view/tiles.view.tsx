import { reatomComponent } from "@reatom/react";

import { sectionIcons } from "@/modules/sections";
import { cn, RoundPicture, tileGridClass } from "@/modules/ui";

import type { Tile } from "../today.lib.ts";
import type { TodayModel } from "../vm/today.vm.ts";

function TileValue({ value, valueLabel, isAlert }: Pick<Tile, "value" | "valueLabel" | "isAlert">) {
  if (value === null) {
    return null;
  }

  return (
    <>
      {valueLabel !== undefined && <span className="sr-only">{valueLabel}</span>}
      <span
        aria-hidden={value === undefined || valueLabel !== undefined}
        className={cn(
          "font-display text-value leading-none",
          isAlert ? "alert-figure" : value === undefined && "text-section-muted",
        )}
      >
        {value ?? "—"}
      </span>
    </>
  );
}

// The tile is square and holds no note (that goes to «Разделы»); an Overdue Task marks its number.
export const Tiles = reatomComponent(
  ({ model }: { model: TodayModel }) => (
    <section aria-label="Разделы" className={tileGridClass}>
      {model.tiles().map(({ module, title, value, valueLabel, isAlert, picture }) => {
        const Icon = sectionIcons[module];
        const icon = <Icon className="size-5 text-section-icon" strokeWidth={1.75} aria-hidden />;

        return (
          <button
            key={module}
            type="button"
            data-section={module}
            className="flex aspect-square min-w-0 flex-col items-start gap-1 rounded-card border-frame shadow-card bg-section-fill p-[calc(0.75rem-var(--frame-width))] text-left text-section-foreground active:bg-section-pressed press"
            onClick={() => {
              model.openTile(module);
            }}
          >
            {picture === undefined ? icon : <RoundPicture src={picture} fallback={icon} />}
            <span className="mt-auto flex w-full flex-col items-start gap-1">
              <span className="w-full text-footnote font-medium break-words hyphens-auto">
                {title}
              </span>
              <TileValue value={value} valueLabel={valueLabel} isAlert={isAlert} />
            </span>
          </button>
        );
      })}
    </section>
  ),
  "Tiles",
);
