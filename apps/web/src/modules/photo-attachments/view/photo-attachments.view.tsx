import { reatomComponent } from "@reatom/react";
import { ImagePlus, LoaderCircle, X } from "lucide-react";

import { FallbackImage, Button, ChipGroup, FilePick } from "@/modules/ui";

import type { Attachment, PhotoAttachmentsModel } from "../vm/photo-attachments.vm.ts";

type AttachmentsProps = { model: PhotoAttachmentsModel; hint: string | undefined };

function Tile({
  item,
  label,
  onRemove,
}: {
  item: Attachment;
  label: string;
  onRemove: () => void;
}) {
  return (
    <div className="relative size-20 overflow-hidden rounded-photo bg-muted">
      {item.status === "ready" && (
        <FallbackImage
          src={item.photo.urls.thumb}
          className="size-full rounded-[inherit] object-cover photo-edge"
        />
      )}
      {item.status === "uploading" && (
        <span className="absolute inset-0 flex items-center justify-center rounded-[inherit] border-frame border-input">
          <LoaderCircle className="animate-spin text-muted-foreground" />
        </span>
      )}
      {item.status === "failed" && (
        <span className="absolute inset-0 flex [align-items:var(--photo-note-align)] justify-center rounded-[inherit] border-frame border-invalid p-1 text-center text-photo-note text-destructive-text">
          {item.reason}
        </span>
      )}
      <Button
        type="button"
        size="icon-sm"
        variant="secondary"
        className="absolute top-1 right-1 size-6 rounded-pill [--ring:var(--photo-ring)] [--secondary-foreground:var(--photo-action-foreground)] [--secondary:var(--photo-action)]"
        aria-label={label}
        onClick={onRemove}
      >
        <X />
      </Button>
    </div>
  );
}

export const PhotoAttachments = reatomComponent(
  ({ model, hint }: AttachmentsProps) => (
    <div className="flex flex-col gap-2">
      <ChipGroup label="Фото">
        {model.items().map((item, index) => (
          <Tile
            key={item.key}
            item={item}
            label={`Убрать фото ${index + 1}`}
            onRemove={() => {
              model.remove(item.key);
            }}
          />
        ))}
        {model.canAdd() && (
          <FilePick
            className="flex size-20 items-center justify-center rounded-photo border-control border-dashed border-input text-muted-foreground"
            onPick={model.add}
          >
            <ImagePlus aria-hidden />
            <span className="sr-only">Добавить фото</span>
          </FilePick>
        )}
      </ChipGroup>
      {hint !== undefined && <p className="text-sm text-muted-foreground">{hint}</p>}
    </div>
  ),
  "PhotoAttachments",
);
