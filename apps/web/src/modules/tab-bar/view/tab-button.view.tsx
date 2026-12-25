import { House, LayoutGrid, type LucideIcon } from "lucide-react";

import { sectionIcons } from "@/modules/sections";

import type { TabId, TabItem } from "../vm/tab-bar.vm.ts";

type TabButtonProps = { tab: TabItem; onOpen: (tab: TabId) => void };

const tabIcons: Record<TabId, LucideIcon> = { ...sectionIcons, today: House, sections: LayoutGrid };

export function TabButton({ tab, onOpen }: TabButtonProps) {
  const Icon = tabIcons[tab.id];

  return (
    <button
      type="button"
      data-section={tab.id}
      aria-current={tab.isActive ? "page" : undefined}
      className="group press press-flat flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-pill py-1.5 text-muted-foreground aria-[current=page]:bg-tab-active aria-[current=page]:text-nav-active-foreground aria-[current=page]:shadow-nav-active"
      onClick={() => {
        onOpen(tab.id);
      }}
    >
      <Icon
        className="size-7 fill-transparent group-aria-[current=page]:fill-nav-active-tint group-aria-[current=page]:text-nav-active-icon group-aria-[current=page]:[stroke-width:2.25] motion-safe:group-aria-[current=page]:animate-tab-pop"
        strokeWidth={1.75}
        aria-hidden
      />
      <span className="max-w-full truncate text-tab-label font-medium">{tab.title}</span>
    </button>
  );
}
