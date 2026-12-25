import type { Appearance } from "../vm/appearance.vm.ts";

const tiles = ["feed", "tasks", "pet", "goals"];

// Today in miniature, drawn at full size and zoomed out so frames and shadows shrink with it. It
// holds no text: a letter would fetch Neo-brutalism's fonts in the Telegram look.
export function AppearancePreview({ appearance }: { appearance: Appearance }) {
  return (
    <span
      data-appearance={appearance}
      className="flex h-66 flex-col gap-3 overflow-hidden rounded-card border-control border-border bg-page pb-4 [zoom:0.5]"
    >
      <span
        data-section="today"
        className="flex border-b-frame border-border bg-header px-4 pt-5 pb-4"
      >
        <span className="h-4 w-1/2 rounded-pill bg-header-foreground" />
      </span>
      <span className="grid flex-1 grid-cols-2 gap-3 px-4">
        {tiles.map((section) => (
          <span
            key={section}
            data-section={section}
            className="flex flex-col justify-between rounded-card border-frame border-border bg-section-fill p-3 shadow-tile"
          >
            <span className="size-3.5 rounded-pill bg-section-icon" />
            <span className="h-1.5 w-2/3 rounded-pill bg-section-foreground" />
          </span>
        ))}
      </span>
      <span className="mx-4 mt-1 h-9 rounded-control border-frame border-border bg-primary shadow-control" />
    </span>
  );
}
