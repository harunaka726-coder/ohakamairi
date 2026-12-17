/**
 * Anonymous analytics wrapper.
 * Swap the body later for Plausible / Umami / GA4 — never send PII.
 */

export type AnalyticsEvent =
  | "grave_created"
  | "weed_cleaned"
  | "stone_polished"
  | "offering_placed"
  | "share_card_generated"
  | "ics_downloaded"
  | "backup_exported"
  | "premium_unlocked";

export type AnalyticsProps = Record<string, string | number | boolean | undefined>;

export function track(event: AnalyticsEvent, props?: AnalyticsProps): void {
  if (typeof window === "undefined") return;
  // Intentionally no personal data (names, photos, dates, memos).
  console.log("[analytics]", event, props ?? {});
}
