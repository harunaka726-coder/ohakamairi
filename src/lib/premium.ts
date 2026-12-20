import {
  FREE_GRAVE_LIMIT,
  FREE_PHOTO_LIMIT,
  PREMIUM_PHOTO_LIMIT,
} from "./types";

/**
 * Premium feature gating for the one-time unlock (¥500, Stripe Checkout).
 * premiumUnlocked is derived from the `pm_is_premium` localStorage flag.
 */

export type PremiumFeature =
  | "unlimited_graves"
  | "custom_offering_photo"
  | "multiple_photos"
  | "real_grave_photo"
  | "season_themes";

export function canCreateGrave(
  graveCount: number,
  premiumUnlocked: boolean
): boolean {
  if (premiumUnlocked) return true;
  return graveCount < FREE_GRAVE_LIMIT;
}

export function photoLimit(premiumUnlocked: boolean): number {
  return premiumUnlocked ? PREMIUM_PHOTO_LIMIT : FREE_PHOTO_LIMIT;
}

export function canUseFeature(
  feature: PremiumFeature,
  premiumUnlocked: boolean
): boolean {
  if (premiumUnlocked) return true;
  if (feature === "unlimited_graves") return false;
  if (feature === "custom_offering_photo") return false;
  if (feature === "multiple_photos") return false;
  if (feature === "real_grave_photo") return false;
  if (feature === "season_themes") return false;
  return false;
}

export const PREMIUM_PLACEHOLDER = {
  priceYen: 500,
  titleJa: "プレミアム（買い切り）",
  titleEn: "Premium (one-time)",
  featuresJa: [
    "登録人数の上限解除",
    "複数写真・実物のお墓写真",
    "カスタムお供え（写真）",
  ],
  featuresEn: [
    "Unlimited memorial spaces",
    "Multiple / real grave photos",
    "Custom photo offerings",
  ],
};
