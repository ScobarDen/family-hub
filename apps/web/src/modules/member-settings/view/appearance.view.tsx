import { reatomComponent } from "@reatom/react";
import { useId } from "react";

import { RadioCard, RadioGroup, Section } from "@/modules/ui";

import type { AppearanceModel } from "../vm/appearance.vm.ts";
import { AppearancePreview } from "./appearance-preview.view.tsx";

export type AppearanceSettingProps = { model: AppearanceModel };

// The one View that reads the Appearance: everything else takes it as token values (ADR 0024).
export const AppearanceSetting = reatomComponent(({ model }: AppearanceSettingProps) => {
  const hintId = useId();
  const current = model.current();

  return (
    <Section title="Оформление" footer={<p id={hintId}>{model.hint}</p>}>
      <RadioGroup
        aria-label="Оформление"
        aria-describedby={hintId}
        value={current}
        onValueChange={model.choose}
        className="grid grid-cols-2 gap-4 p-4"
      >
        {model.choices.map(({ value, label }) => (
          <RadioCard
            key={value}
            value={value}
            label={label}
            isSelected={value === current}
            preview={<AppearancePreview appearance={value} />}
          />
        ))}
      </RadioGroup>
    </Section>
  );
}, "AppearanceSetting");
