import { reatomComponent } from "@reatom/react";
import { Plus } from "lucide-react";

import type { SidebarModel } from "../sidebar.vm.ts";
import { SidebarItem } from "./sidebar-item.view.tsx";

export const Sidebar = reatomComponent(
  ({ model }: { model: SidebarModel }) => (
    <nav
      aria-label="Разделы"
      className="glass fixed inset-y-0 left-0 z-40 flex w-64 flex-col gap-4 border-r-divider border-border px-3 pt-[calc(var(--safe-area-top)+1rem)] pb-[calc(var(--safe-area-bottom)+1rem)]"
    >
      <button
        type="button"
        aria-haspopup="dialog"
        className="press flex items-center gap-2 rounded-nav-action border-frame bg-primary px-4 py-2.5 text-subhead font-medium text-primary-foreground shadow-action select-none"
        onClick={model.add}
      >
        <Plus className="size-5" aria-hidden />
        Добавить
      </button>
      <ul className="-m-(--nav-focus-room) flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto p-(--nav-focus-room)">
        {model.items().map((item) => (
          <li key={item.id}>
            <SidebarItem item={item} onOpen={model.open} />
          </li>
        ))}
      </ul>
      <SidebarItem item={model.profile()} onOpen={model.open} />
    </nav>
  ),
  "Sidebar",
);
