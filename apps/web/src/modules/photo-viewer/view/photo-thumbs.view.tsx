import type { Photo } from "@family-hub/contract";

import { FallbackImage, cn } from "@/modules/ui";

type PhotoThumbsProps = {
  photos: Photo[];
  onOpen: (photoId: string) => void;
  // The strip's own layout and the size of one thumb.
  className: string;
  thumbClassName: string;
  // One name for every thumb when they all do the same, such as opening the Album.
  label?: string;
  // Photos left out of the strip, shown as «+N» over the last one.
  more?: number;
  resolution?: "thumb" | "medium";
};

// Focused, it rises over its neighbours: the outline is wider than the gap between them.
const thumbClass = "relative shrink-0 overflow-hidden bg-muted focus-visible:z-10";

function thumbName(position: number, shown: number, more: number): string {
  const name = `Открыть фото ${position} из ${shown + more}`;

  return position === shown && more > 0 ? `${name}, ещё ${more} фото` : name;
}

export function PhotoThumbs({
  photos,
  onOpen,
  className,
  thumbClassName,
  label,
  more = 0,
  resolution = "thumb",
}: PhotoThumbsProps) {
  if (photos.length === 0) {
    return null;
  }

  return (
    <div className={className}>
      {photos.map((photo, index) => (
        <button
          key={photo.id}
          type="button"
          className={cn(thumbClass, thumbClassName)}
          aria-label={label ?? thumbName(index + 1, photos.length, more)}
          onClick={() => {
            onOpen(photo.id);
          }}
        >
          <FallbackImage
            src={photo.urls[resolution]}
            loading="lazy"
            className="size-full rounded-[inherit] object-cover photo-edge"
          />
          {index === photos.length - 1 && more > 0 && (
            <span className="absolute inset-0 flex items-center justify-center bg-photo-scrim text-sm font-medium text-white">
              +{more}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
