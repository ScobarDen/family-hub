import { reatomComponent } from "@reatom/react";
import { Settings } from "lucide-react";

import { SectionBadge, sectionIcons } from "@/modules/sections";
import { ScreenTitle, Section, SectionItem } from "@/modules/ui";

import type { SectionRow, SectionsModel } from "../vm/sections.vm.ts";

function SectionRows({ model, rows }: { model: SectionsModel; rows: SectionRow[] }) {
  return rows.map(({ module, title }) => (
    <SectionItem
      key={module}
      leading={<SectionBadge section={module} icon={sectionIcons[module]} />}
      title={title}
      onClick={() => {
        model.open(module);
      }}
    />
  ));
}

export const Sections = reatomComponent(
  ({ model }: { model: SectionsModel }) => (
    <>
      <ScreenTitle title="Разделы" />
      <Section
        title="На панели"
        aside={
          <button type="button" className="link" onClick={model.configure}>
            Настроить панель
          </button>
        }
      >
        <SectionRows model={model} rows={model.slotted()} />
      </Section>
      <Section title="Остальные">
        <SectionRows model={model} rows={model.rest()} />
      </Section>
      <Section>
        <SectionItem
          leading={<SectionBadge section="profile" icon={Settings} />}
          title="Семья и настройки"
          onClick={model.openSettings}
        />
      </Section>
    </>
  ),
  "Sections",
);
