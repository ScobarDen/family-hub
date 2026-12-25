import { reatomComponent } from "@reatom/react";
import type { ReactNode } from "react";

import type { TabBarModel } from "../vm/tab-bar.vm.ts";
import { TabButton } from "./tab-button.view.tsx";

export type TabBarProps = {
  model: TabBarModel;
  center?: ReactNode;
};

export const TabBar = reatomComponent(({ model, center }: TabBarProps) => {
  const { start, end } = model.tabs();

  return (
    <nav aria-label="Разделы" className="fixed inset-x-0 bottom-0 z-40 px-4 pb-(--bar-bottom)">
      <div className="glass mx-auto flex max-w-lg items-center rounded-bar border-bar border-edge p-1 shadow-bar">
        {start.map((tab) => (
          <TabButton key={tab.id} tab={tab} onOpen={model.open} />
        ))}
        {center !== undefined && <div className="flex shrink-0 justify-center px-1">{center}</div>}
        {end.map((tab) => (
          <TabButton key={tab.id} tab={tab} onOpen={model.open} />
        ))}
      </div>
    </nav>
  );
}, "TabBar");
