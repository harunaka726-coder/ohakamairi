import type { GraveProfile } from "./types";

/** Normalize legacy single photo + photos array into one list. */
export function getGravePhotos(grave: Pick<GraveProfile, "photoBase64" | "photosBase64">): string[] {
  if (grave.photosBase64 && grave.photosBase64.length > 0) {
    return grave.photosBase64;
  }
  if (grave.photoBase64) return [grave.photoBase64];
  return [];
}

/**
 * Photos shown on the scene (cycle / random).
 * Real style includes the site photo when present.
 */
export function getDisplayPhotos(
  grave: Pick<
    GraveProfile,
    "photoBase64" | "photosBase64" | "sitePhotoBase64" | "style"
  >
): string[] {
  const portraits = getGravePhotos(grave);
  if (grave.style === "real" && grave.sitePhotoBase64) {
    const rest = portraits.filter((p) => p !== grave.sitePhotoBase64);
    return [grave.sitePhotoBase64, ...rest];
  }
  return portraits;
}

export function pickRandomPhoto(photos: string[]): string | undefined {
  if (photos.length === 0) return undefined;
  if (photos.length === 1) return photos[0];
  return photos[Math.floor(Math.random() * photos.length)];
}

export function pickRandomIndex(length: number): number {
  if (length <= 0) return 0;
  return Math.floor(Math.random() * length);
}

export function nextPhotoIndex(current: number, length: number): number {
  if (length <= 0) return 0;
  return (current + 1) % length;
}

/** Persist shape: keep photosBase64 + mirror first into photoBase64 for older exports. */
export function photosForSave(photos: string[]): {
  photosBase64?: string[];
  photoBase64?: string;
} {
  if (photos.length === 0) {
    return { photosBase64: undefined, photoBase64: undefined };
  }
  return {
    photosBase64: photos,
    photoBase64: photos[0],
  };
}
