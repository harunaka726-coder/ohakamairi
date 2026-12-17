import {
  addDays,
  daysBetween,
  nextAnniversary,
  nextHigan,
  nextMonthlyMemorial,
  nextObon,
  toDate,
  wouldBeAge,
  yearsAndMonthsSince,
} from "./dates";
import type {
  CustomAnniversary,
  DateParts,
  Locale,
  MilestoneMode,
} from "./types";

/** Japanese memorial milestones keyed by days/years after death. */
export interface MilestoneDef {
  id: string;
  /** Days after death for fixed-day rites; undefined if year-based */
  daysAfter?: number;
  /** Years after death for kaiki (回忌). Note: 一周忌 = 1 year, 三回忌 = 2 years, etc. */
  yearsAfter?: number;
  labelJa: string;
  labelEn: string;
  /** 忌日法要 (mourning) vs 年忌法要 (yearly) */
  kind: "kichu" | "nenki";
}

/** 忌日法要 + 年忌法要 */
export const JAPANESE_MILESTONES: MilestoneDef[] = [
  // 忌日法要
  { id: "shonanoka", daysAfter: 7, labelJa: "初七日", labelEn: "7th Day", kind: "kichu" },
  { id: "futananoka", daysAfter: 14, labelJa: "二七日", labelEn: "14th Day", kind: "kichu" },
  { id: "minanoka", daysAfter: 21, labelJa: "三七日", labelEn: "21st Day", kind: "kichu" },
  { id: "yonanoka", daysAfter: 28, labelJa: "四七日", labelEn: "28th Day", kind: "kichu" },
  { id: "itsunanoka", daysAfter: 35, labelJa: "五七日", labelEn: "35th Day", kind: "kichu" },
  { id: "munanoka", daysAfter: 42, labelJa: "六七日", labelEn: "42nd Day", kind: "kichu" },
  { id: "49", daysAfter: 49, labelJa: "四十九日", labelEn: "49th Day", kind: "kichu" },
  { id: "100", daysAfter: 100, labelJa: "百か日", labelEn: "100th Day", kind: "kichu" },
  // 年忌法要
  { id: "1y", yearsAfter: 1, labelJa: "一周忌", labelEn: "1st Anniversary", kind: "nenki" },
  { id: "3", yearsAfter: 2, labelJa: "三回忌", labelEn: "3rd Memorial", kind: "nenki" },
  { id: "7", yearsAfter: 6, labelJa: "七回忌", labelEn: "7th Memorial", kind: "nenki" },
  { id: "13", yearsAfter: 12, labelJa: "十三回忌", labelEn: "13th Memorial", kind: "nenki" },
  { id: "17", yearsAfter: 16, labelJa: "十七回忌", labelEn: "17th Memorial", kind: "nenki" },
  { id: "23", yearsAfter: 22, labelJa: "二十三回忌", labelEn: "23rd Memorial", kind: "nenki" },
  { id: "27", yearsAfter: 26, labelJa: "二十七回忌", labelEn: "27th Memorial", kind: "nenki" },
  { id: "33", yearsAfter: 32, labelJa: "三十三回忌", labelEn: "33rd Memorial", kind: "nenki" },
  { id: "50", yearsAfter: 49, labelJa: "五十回忌", labelEn: "50th Memorial", kind: "nenki" },
];

export interface NextMilestone {
  id: string;
  label: string;
  date: Date;
  daysLeft: number;
}

export interface MemorialInfo {
  years: number;
  months: number;
  daysSinceDeath: number;
  nextMonthly: { date: Date; daysLeft: number };
  nextAnniversary: { date: Date; daysLeft: number };
  nextMilestone: NextMilestone | null;
  wouldBeAge: number | null;
  nextObon: { date: Date; daysLeft: number };
  nextHigan: { date: Date; daysLeft: number };
}

export function milestoneDate(death: Date, def: MilestoneDef): Date {
  if (def.daysAfter != null) return addDays(death, def.daysAfter);
  if (def.yearsAfter != null) {
    const d = new Date(death);
    d.setFullYear(d.getFullYear() + def.yearsAfter);
    return d;
  }
  return death;
}

export type CalendarMarkerKind =
  | "visit"
  | "monthly"
  | "anniversary"
  | "milestone"
  | "seasonal"
  | "custom";

export interface CalendarMarker {
  kind: CalendarMarkerKind;
  label: string;
}

/** Clamp day-of-month into a real calendar day (e.g. Jan 31 → Jan 31, Feb 31 → Feb 28/29). */
function dayInMonth(year: number, monthIndex: number, day: number): number | null {
  const last = new Date(year, monthIndex + 1, 0).getDate();
  if (day < 1) return null;
  return Math.min(day, last);
}

/**
 * Memorial markers for a given calendar month (monthIndex 0–11).
 * Visits are passed separately and merged by the caller if needed.
 */
export function memorialMarkersForMonth(
  year: number,
  monthIndex: number,
  death: DateParts,
  mode: MilestoneMode,
  locale: Locale,
  custom: CustomAnniversary[] = []
): Map<number, CalendarMarker[]> {
  const map = new Map<number, CalendarMarker[]>();

  const push = (day: number, marker: CalendarMarker) => {
    const list = map.get(day) ?? [];
    if (!list.some((m) => m.kind === marker.kind && m.label === marker.label)) {
      list.push(marker);
      map.set(day, list);
    }
  };

  const memorialDay = dayInMonth(year, monthIndex, death.day);
  if (memorialDay != null) {
    if (monthIndex + 1 === death.month) {
      push(memorialDay, {
        kind: "anniversary",
        label: locale === "ja" ? "命日" : "Anniv.",
      });
    } else {
      push(memorialDay, {
        kind: "monthly",
        label: locale === "ja" ? "月命日" : "Monthly",
      });
    }
  }

  if (mode === "japanese") {
    const deathDate = toDate(death);
    for (const def of JAPANESE_MILESTONES) {
      const d = milestoneDate(deathDate, def);
      if (d.getFullYear() === year && d.getMonth() === monthIndex) {
        push(d.getDate(), {
          kind: "milestone",
          label: locale === "ja" ? def.labelJa : def.labelEn,
        });
      }
    }
    // お盆（現代的な目安：8/13）・お彼岸（春分・秋分の目安）
    if (monthIndex === 7) {
      push(13, {
        kind: "seasonal",
        label: locale === "ja" ? "お盆" : "Obon",
      });
    }
    if (monthIndex === 2) {
      push(20, {
        kind: "seasonal",
        label: locale === "ja" ? "お彼岸" : "Higan",
      });
    }
    if (monthIndex === 8) {
      push(23, {
        kind: "seasonal",
        label: locale === "ja" ? "お彼岸" : "Higan",
      });
    }
  }

  for (const a of custom) {
    const aYear = a.year != null ? Number(a.year) : undefined;
    const aMonth = Number(a.month);
    const aDay = Number(a.day);
    if (aYear != null && aYear !== year) continue;
    if (aMonth !== monthIndex + 1) continue;
    const d = dayInMonth(year, monthIndex, aDay);
    if (d == null) continue;
    const label =
      (a.label && String(a.label).trim()) ||
      (locale === "ja" ? "記念日" : "Day");
    push(d, { kind: "custom", label });
  }

  return map;
}

export function getNextJapaneseMilestone(
  death: DateParts,
  locale: Locale,
  from: Date = new Date()
): NextMilestone | null {
  const deathDate = toDate(death);
  const today = new Date(from.getFullYear(), from.getMonth(), from.getDate());

  for (const def of JAPANESE_MILESTONES) {
    const date = milestoneDate(deathDate, def);
    const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    if (day >= today) {
      return {
        id: def.id,
        label: locale === "ja" ? def.labelJa : def.labelEn,
        date: day,
        daysLeft: daysBetween(today, day),
      };
    }
  }
  return null;
}

/** Japanese rites (忌日・年忌) falling on a given calendar day. */
export function japaneseRitesOnDate(
  death: DateParts,
  locale: Locale,
  day: Date
): { id: string; label: string; kind: "kichu" | "nenki" }[] {
  const deathDate = toDate(death);
  const y = day.getFullYear();
  const m = day.getMonth();
  const d = day.getDate();
  const out: { id: string; label: string; kind: "kichu" | "nenki" }[] = [];
  for (const def of JAPANESE_MILESTONES) {
    const md = milestoneDate(deathDate, def);
    if (md.getFullYear() === y && md.getMonth() === m && md.getDate() === d) {
      out.push({
        id: def.id,
        label: locale === "ja" ? def.labelJa : def.labelEn,
        kind: def.kind,
      });
    }
  }
  return out;
}

/** Upcoming rites within `withinDays` (inclusive of today), for notifications. */
export function upcomingJapaneseRites(
  death: DateParts,
  locale: Locale,
  from: Date = new Date(),
  withinDays = 1
): { id: string; label: string; date: Date; daysLeft: number }[] {
  const deathDate = toDate(death);
  const today = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const results: { id: string; label: string; date: Date; daysLeft: number }[] =
    [];
  for (const def of JAPANESE_MILESTONES) {
    const date = milestoneDate(deathDate, def);
    const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const left = daysBetween(today, day);
    if (left >= 0 && left <= withinDays) {
      results.push({
        id: def.id,
        label: locale === "ja" ? def.labelJa : def.labelEn,
        date: day,
        daysLeft: left,
      });
    }
  }
  return results;
}

export function computeMemorialInfo(
  death: DateParts,
  birth: DateParts | undefined,
  mode: MilestoneMode,
  locale: Locale,
  from: Date = new Date()
): MemorialInfo {
  const deathDate = toDate(death);
  const today = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const ym = yearsAndMonthsSince(deathDate, today);
  const monthly = nextMonthlyMemorial(death, today);
  const anni = nextAnniversary(death, today);
  const obon = nextObon(today);
  const higan = nextHigan(today);

  return {
    years: ym.years,
    months: ym.months,
    daysSinceDeath: daysBetween(deathDate, today),
    nextMonthly: { date: monthly, daysLeft: daysBetween(today, monthly) },
    nextAnniversary: { date: anni, daysLeft: daysBetween(today, anni) },
    nextMilestone:
      mode === "japanese" ? getNextJapaneseMilestone(death, locale, today) : null,
    wouldBeAge: birth ? wouldBeAge(birth, today) : null,
    nextObon: { date: obon, daysLeft: daysBetween(today, obon) },
    nextHigan: { date: higan, daysLeft: daysBetween(today, higan) },
  };
}

/** Decay level 0–1 based on days since last care. */
export function careDecay(
  lastCareAt: string | undefined,
  now: Date = new Date(),
  debugExtraDays = 0,
  fullDecayDays = 14
): number {
  if (!lastCareAt) return 0.85;
  const last = new Date(lastCareAt);
  const days = daysBetween(last, now) + debugExtraDays;
  return Math.min(1, Math.max(0, days / fullDecayDays));
}

export function daysSinceCare(
  lastCareAt: string | undefined,
  now: Date = new Date(),
  debugExtraDays = 0
): number | null {
  if (!lastCareAt) return null;
  return daysBetween(new Date(lastCareAt), now) + debugExtraDays;
}
