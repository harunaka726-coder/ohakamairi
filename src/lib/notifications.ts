import { formatISODate } from "./dates";
import { upcomingJapaneseRites } from "./memorial";
import type { GraveProfile, Locale } from "./types";

const STORAGE_KEY = "pocket-memorial-notified";

type NotifiedMap = Record<string, true>;

function loadNotified(): NotifiedMap {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") as NotifiedMap;
  } catch {
    return {};
  }
}

function markNotified(key: string) {
  const map = loadNotified();
  map[key] = true;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore quota
  }
}

/**
 * When notifications are enabled, gently remind about today's (and tomorrow's)
 * 忌日・年忌 for Japanese-mode graves. Deduped per rite per day.
 */
export function checkMemorialNotifications(
  graves: GraveProfile[],
  locale: Locale,
  enabled: boolean
): void {
  if (!enabled) return;
  if (typeof window === "undefined") return;
  if (!("Notification" in window)) return;
  if (Notification.permission !== "granted") return;

  const now = new Date();
  const notified = loadNotified();
  const appName = locale === "ja" ? "ポケットメモリアル" : "Pocket Memorial";

  for (const grave of graves) {
    if (grave.milestoneMode !== "japanese") continue;
    const name = grave.nickname || grave.name;
    const rites = upcomingJapaneseRites(grave.deathDate, locale, now, 1);

    for (const rite of rites) {
      const dayKey = formatISODate(rite.date);
      const key = `${grave.id}:${rite.id}:${dayKey}`;
      if (notified[key]) continue;

      const when =
        rite.daysLeft === 0
          ? locale === "ja"
            ? "今日"
            : "today"
          : locale === "ja"
            ? "明日"
            : "tomorrow";

      const body =
        locale === "ja"
          ? `${name}さんの${rite.label}が${when}です。`
          : `${rite.label} for ${name} is ${when}.`;

      try {
        new Notification(appName, {
          body,
          silent: true,
          tag: key,
        });
        markNotified(key);
      } catch {
        // ignore
      }
    }
  }
}
