"use client";

import { usePhoto, type PhotoDetail } from "@/demo/google-photos/state/photo";
import { PhotoCanvas } from "./photo-canvas";
import { BackButton } from "./back-button";
import { FavoriteButton } from "./favorite-button";
import { PhotoMeta } from "./photo-meta";
export default function PhotoDetailPage({
  initialData,
}: {
  initialData: PhotoDetail;
}) {
  const photo = usePhoto((state) => ({
    actions: state.actions,
  }));
  photo.actions.init(initialData);
  return (
    <div className="relative block h-full bg-white">
      <BackButton />
      <FavoriteButton
        id={initialData.id}
        key={initialData.id}
        initial={initialData.favorite ?? false}
      />
      <PhotoCanvas photo={initialData} />
      <PhotoMeta photo={initialData} />
    </div>
  );
}
