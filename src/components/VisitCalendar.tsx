"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { t } from "@/i18n";
import {
  memorialMarkersForMonth,
  type CalendarMarker,
} from "@/lib/memorial";
import type { GraveProfile, Locale, VisitLog } from "@/lib/types";

export function VisitCalendar({
  logs,
  grave,
  locale,
  onDayClick,
}: {
  logs: VisitLog[];
  grave: GraveProfile;
  locale: Locale;
  onDayClick?: (date: string, log: VisitLog | undefined) => void;
}) {
  const dict = t(locale);
  const [cursor, setCursor] = useState(() => {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), 1);
  });

  const year = cursor.getFullYear();
  const month = cursor.getMonth();

  const logsByDate = useMemo(() => {
    const map = new Map<string, VisitLog>();
    for (const l of logs) map.set(l.date, l);
    return map;
  }, [logs]);

  const memorialMap = useMemo(
    () =>
      memorialMarkersForMonth(
        year,
        month,
        grave.deathDate,
        grave.milestoneMode,
        locale,
        grave.anniversaries ?? []
      ),
    [
      year,
      month,
      grave.deathDate,
      grave.milestoneMode,
      grave.anniversaries,
      locale,
    ]
  );

  const firstDow = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date();
  const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  const cells: (number | null)[] = [
    ...Array(firstDow).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const monthLabel =
    locale === "ja"
      ? `${year}年${month + 1}月`
      : cursor.toLocaleDateString("en-US", { year: "numeric", month: "long" });

  const weekdays =
    locale === "ja"
      ? ["日", "月", "火", "水", "木", "金", "土"]
      : ["S", "M", "T", "W", "T", "F", "S"];

  return (
    <section className="animate-fade-in">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm text-ink-muted">{dict.calendarTitle}</h3>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="prev"
            className="rounded-full p-1.5 text-ink-muted hover:bg-bg-soft"
            onClick={() => setCursor(new Date(year, month - 1, 1))}
          >
            <ChevronLeft size={16} />
          </button>
          <span className="min-w-[6.5rem] text-center text-sm text-ink">
            {monthLabel}
          </span>
          <button
            type="button"
            aria-label="next"
            className="rounded-full p-1.5 text-ink-muted hover:bg-bg-soft"
            onClick={() => setCursor(new Date(year, month + 1, 1))}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-y-3 text-center text-[11px]">
        {weekdays.map((w, i) => (
          <div key={`${w}-${i}`} className="text-ink-faint">
            {w}
          </div>
        ))}
        {cells.map((day, i) => {
          if (day == null) return <div key={`e-${i}`} />;
          const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          const log = logsByDate.get(iso);
          const visited = logsByDate.has(iso);
          const markers = memorialMap.get(day) ?? [];
          const isToday = iso === todayIso;
          const primary = primaryMarker(markers);
          const clickable = visited;

          return (
            <button
              key={iso}
              type="button"
              disabled={!clickable}
              onClick={() => onDayClick?.(iso, log)}
              className={`relative mx-auto flex min-h-[2.75rem] w-full flex-col items-center justify-start pt-0.5 ${
                isToday ? "rounded-lg bg-bg-soft/80" : ""
              } ${clickable ? "cursor-pointer active:scale-95" : "cursor-default"}`}
            >
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-[12px] ${
                  primary?.kind === "anniversary" ||
                  primary?.kind === "milestone" ||
                  primary?.kind === "seasonal" ||
                  primary?.kind === "custom"
                    ? "bg-accent/15 font-medium text-ink"
                    : "text-ink-muted"
                }`}
              >
                {day}
              </span>
              {primary && (
                <span
                  className={`mt-0.5 max-w-[2.8rem] truncate text-[8px] leading-tight ${
                    primary.kind === "anniversary"
                      ? "text-accent"
                      : primary.kind === "milestone"
                        ? "text-moss"
                        : primary.kind === "seasonal"
                          ? "text-leaf"
                          : primary.kind === "custom"
                            ? "text-accent-soft"
                            : "text-ink-faint"
                  }`}
                  title={markers.map((m) => m.label).join(" · ")}
                >
                  {shortLabel(primary.label, locale)}
                </span>
              )}
              {visited && (
                <span
                  className="mt-0.5 h-1.5 w-1.5 rounded-full bg-accent"
                  title={dict.calendarVisit}
                  aria-hidden
                />
              )}
            </button>
          );
        })}
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-ink-faint">
        <li>
          <span className="text-accent">●</span> {dict.calendarAnniversary}
        </li>
        <li>
          <span className="text-ink-faint">●</span> {dict.calendarMonthly}
        </li>
        {grave.milestoneMode === "japanese" && (
          <>
            <li>
              <span className="text-moss">●</span> {dict.calendarMilestone}
            </li>
            <li>
              <span className="text-leaf">●</span> {dict.calendarSeasonal}
            </li>
          </>
        )}
        {(grave.anniversaries?.length ?? 0) > 0 && (
          <li>
            <span className="text-accent-soft">●</span> {dict.calendarCustom}
          </li>
        )}
        <li>
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent align-middle" />{" "}
          {dict.calendarVisit}
        </li>
      </ul>
    </section>
  );
}

function primaryMarker(markers: CalendarMarker[]): CalendarMarker | undefined {
  const order = [
    "anniversary",
    "custom",
    "milestone",
    "seasonal",
    "monthly",
  ] as const;
  for (const kind of order) {
    const found = markers.find((m) => m.kind === kind);
    if (found) return found;
  }
  return markers[0];
}

function shortLabel(label: string, locale: Locale): string {
  if (locale === "ja") {
    if (label === "命日" || label === "月命日") return label;
    return label.length > 4 ? label.slice(0, 4) : label;
  }
  if (label === "Anniv." || label === "Monthly") return label;
  return label.length > 6 ? `${label.slice(0, 5)}…` : label;
}
