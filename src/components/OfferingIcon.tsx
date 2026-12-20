import type { OfferingPresetId } from "@/lib/types";

/** Offerings shown in the picker, in order. "custom" (photo) is premium. */
export const OFFERING_PRESETS: OfferingPresetId[] = [
  "flowers",
  "flowers2",
  "incense",
  "wagashi",
  "fruit",
  "coffee",
  "beer",
  "sake",
];

export const FLOWER_PRESETS: readonly string[] = ["flowers", "flowers2"];

const OFFERING_IMAGES: Partial<Record<string, string>> = {
  flowers: "/offerings/flower1.png",
  flowers2: "/offerings/flower2.png",
  incense: "/offerings/senko.png",
  wagashi: "/offerings/manju.png",
  fruit: "/offerings/fluits.png",
  coffee: "/offerings/coffee.png",
  beer: "/offerings/beer.png",
  sake: "/offerings/sake.png",
};

/** Older saved offerings without an image */
const LEGACY_EMOJI: Record<string, string> = {
  candle: "🕯️",
  tea: "🫖",
  wine: "🍷",
  pet_treat: "🦴",
  green_tea: "🍵",
  water: "💧",
  custom: "🖼️",
};

/** Relative height so a bouquet reads larger than a cup or a sweet. */
const HEIGHT_RATIO: Record<string, number> = {
  flowers: 1,
  flowers2: 1,
  incense: 0.9,
  coffee: 0.8,
  beer: 0.9,
  sake: 0.9,
  fruit: 0.62,
  wagashi: 0.55,
};

export function OfferingIcon({
  presetId,
  photo,
  size,
  className = "",
}: {
  presetId: string;
  photo?: string;
  /** Height in px of the tallest offering (flowers) */
  size: number;
  className?: string;
}) {
  if (presetId === "custom" && photo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={photo}
        alt=""
        className={`rounded-sm border border-line object-cover ${className}`}
        style={{ width: size * 0.85, height: size * 0.85 }}
        draggable={false}
      />
    );
  }
  const src = OFFERING_IMAGES[presetId];
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        className={`w-auto max-w-none object-contain ${className}`}
        style={{ height: size * (HEIGHT_RATIO[presetId] ?? 0.8) }}
        draggable={false}
      />
    );
  }
  return (
    <span className={className} style={{ fontSize: size * 0.6, lineHeight: 1 }}>
      {LEGACY_EMOJI[presetId] ?? "✦"}
    </span>
  );
}
