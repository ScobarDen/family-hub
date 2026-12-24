import { Plus } from "lucide-react";

import type { QuickAddModel } from "../quick-add.vm.ts";

export function QuickAddButton({ model }: { model: QuickAddModel }) {
  return (
    <button
      type="button"
      aria-label="Добавить"
      aria-haspopup="dialog"
      className="press flex size-12 items-center justify-center rounded-pill border-frame bg-primary text-primary-foreground shadow-action select-none [--press-scale:none]"
      onClick={model.open}
    >
      <Plus className="size-6" aria-hidden />
    </button>
  );
}
