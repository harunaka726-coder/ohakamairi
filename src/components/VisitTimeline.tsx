"use client";

import { fill, t } from "@/i18n";
import { formatDotDate } from "@/lib/dates";
import { daysSinceCare } from "@/lib/memorial";
import type { GraveProfile, Locale, VisitLog } from "@/lib/types";

export function VisitTimeline({
  logs,
  grave,
  locale,
}: {
  logs: VisitLog[];
  grave: GraveProfile;
  locale: Locale;
}) {
  const dict = t(locale);
  const since = daysSinceCare(
    grave.lastCleanedAt || grave.lastPolishedAt,
    new Date(),
    grave.debugExtraDays ?? 0
  );

  return (
    <section className="animate-fade-in space-y-4">
      <div>
        <h3 className="text-sm text-ink-muted">{dict.timelineTitle}</h3>
        <p className="mt-1 text-xs text-ink-faint">
          {since == null
            ? dict.neverCared
            : fill(dict.daysSinceCare, { days: since })}
        </p>
      </div>

      {logs.length === 0 ? (
        <p className="text-sm text-ink-faint">{dict.noLogs}</p>
      ) : (
        <ul className="space-y-3">
          {logs.slice(0, 40).map((log) => (
            <li
              key={log.id}
              className="border-b border-line/60 pb-3 text-sm leading-relaxed text-ink"
            >
              <span className="text-ink-faint">{formatDotDate(log.date)}</span>{" "}
              {log.note ||
                log.actions
                  .map((a) => dict.logActions[a] ?? a)
                  .join(locale === "ja" ? "、" : ", ")}
              {log.memo && (
                <span className="mt-1 block text-xs text-ink-muted">
                  「{log.memo}」
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
