import { reatomComponent } from "@reatom/react";
import { ImagePlus, LoaderCircle, RefreshCw, Trash2 } from "lucide-react";

import { FallbackImage, Button, FilePick, cn } from "@/modules/ui";

import type { PetCard } from "../pets.lib.ts";
import type { PetsScreenModel } from "../vm/pets.vm.ts";

type PetAvatarProps = { card: PetCard; model: PetsScreenModel };

const overlayButton = "flex size-9 items-center justify-center rounded-pill bg-photo-control";
const overlayPick = cn(overlayButton, "border-frame shadow-control press [--press-scale:none]");

const AvatarImage = reatomComponent(({ src, card, model }: PetAvatarProps & { src: string }) => {
  const change = model.avatarChange();
  const isSaving = model.isAvatarSaving();

  return (
    <div className="relative">
      <FallbackImage
        src={src}
        alt={card.name}
        className="aspect-square w-full rounded-card object-cover photo-edge"
      />
      {change !== undefined && (
        <div className="absolute top-2 right-2 flex gap-2 [--ring:var(--photo-ring)] [&_svg]:size-4">
          {isSaving && (
            <span className={cn(overlayButton, "border-frame")}>
              <LoaderCircle className="animate-spin" aria-label="Сохраняем" />
            </span>
          )}
          {!isSaving && change.canUpload && (
            <FilePick className={overlayPick} onPick={model.uploadAvatar}>
              <RefreshCw aria-hidden />
              <span className="sr-only">Заменить фото</span>
            </FilePick>
          )}
          {!isSaving && (
            <Button
              size="icon"
              variant="secondary"
              className={overlayButton}
              aria-label="Убрать фото"
              onClick={model.removeAvatar}
            >
              <Trash2 />
            </Button>
          )}
        </div>
      )}
    </div>
  );
}, "AvatarImage");

const AvatarPlaceholder = reatomComponent(({ model }: Pick<PetAvatarProps, "model">) => {
  if (model.avatarChange()?.canUpload !== true) {
    return null;
  }

  if (model.isAvatarSaving()) {
    return (
      <div className="flex aspect-square w-full items-center justify-center rounded-card border-control border-dashed border-input text-muted-foreground">
        <LoaderCircle className="animate-spin" aria-label="Загружаем" />
      </div>
    );
  }

  return (
    <FilePick
      className="flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-card border-control border-dashed border-input text-muted-foreground"
      onPick={model.uploadAvatar}
    >
      <ImagePlus aria-hidden />
      <span className="text-sm">Добавить фото</span>
    </FilePick>
  );
}, "AvatarPlaceholder");

export const PetAvatar = reatomComponent(({ card, model }: PetAvatarProps) => {
  const change = model.avatarChange();

  if (card.avatar === undefined && change === undefined) {
    return null;
  }

  return (
    <div className="flex flex-col gap-2 px-4 pt-4">
      {card.avatar === undefined ? (
        <AvatarPlaceholder model={model} />
      ) : (
        <AvatarImage src={card.avatar} card={card} model={model} />
      )}
      {change?.hint !== undefined && <p className="text-sm text-muted-foreground">{change.hint}</p>}
    </div>
  );
}, "PetAvatar");
