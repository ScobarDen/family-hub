import { reatomComponent } from "@reatom/react";
import type { ReactNode } from "react";

import type { AppModule } from "@family-hub/contract";

import { sectionIcons } from "@/modules/sections";
import { FilePick, Sheet, SheetContent, SheetTitle } from "@/modules/ui";

import type { QuickAddModel } from "../quick-add.vm.ts";

const tileClass =
  "press-effect flex min-h-24 flex-col items-start justify-between gap-3 rounded-card border-frame bg-section-fill p-4 text-left text-body font-medium text-section-foreground shadow-tile [--press-scale:none] active:bg-section-pressed";

function tileOf(module: AppModule, title: string): ReactNode {
  const Icon = sectionIcons[module];

  return (
    <>
      <Icon className="size-6 text-section-icon" strokeWidth={1.75} aria-hidden />
      {title}
    </>
  );
}

export const QuickAddSheet = reatomComponent(
  ({ model }: { model: QuickAddModel }) => (
    <Sheet open={model.isOpen()} onClose={model.close}>
      <SheetContent>
        <SheetTitle className="sr-only">Добавить</SheetTitle>
        <div className="grid grid-cols-2 gap-3 px-4 pt-2 pb-4">
          {model.tiles().map(({ title, module, target }) => (
            <button
              key={target.kind}
              type="button"
              data-section={module}
              className={tileClass}
              onClick={() => {
                model.add(target);
              }}
            >
              {tileOf(module, title)}
            </button>
          ))}
          {model.canAddPhoto() && (
            <FilePick
              className={tileClass}
              aria-label="Фото"
              data-section="albums"
              onPick={model.addPhotos}
            >
              {tileOf("albums", "Фото")}
            </FilePick>
          )}
        </div>
      </SheetContent>
    </Sheet>
  ),
  "QuickAddSheet",
);
