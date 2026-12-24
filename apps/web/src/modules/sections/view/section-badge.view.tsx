import type { LucideIcon } from "lucide-react";

import type { NavigationTab } from "../sections.types.ts";

type SectionBadgeProps = { section: NavigationTab; icon: LucideIcon };

export function SectionBadge({ section, icon: Icon }: SectionBadgeProps) {
  return (
    <span
      data-section={section}
      className="flex size-section-badge shrink-0 items-center justify-center border-frame bg-section-badge text-section-icon"
    >
      <Icon className="size-5" strokeWidth={1.75} aria-hidden />
    </span>
  );
}
