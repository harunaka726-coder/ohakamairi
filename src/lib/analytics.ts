/**
 * Anonymous analytics wrapper around GA4 (gtag). Never send PII:
 * no names, photos, dates, memos or emails.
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

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export function track(event: AnalyticsEvent, props?: AnalyticsProps): void {
  if (typeof window === "undefined") return;
  if (window.gtag) {
    window.gtag("event", event, props ?? {});
  } else if (process.env.NODE_ENV !== "production") {
    console.log("[analytics]", event, props ?? {});
  }
}
