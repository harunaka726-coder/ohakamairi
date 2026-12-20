import type { DateParts } from "./types";

const WAREKI_ERAS = [
  { name: "令和", start: new Date(2019, 4, 1) },
  { name: "平成", start: new Date(1989, 0, 8) },
  { name: "昭和", start: new Date(1926, 11, 25) },
  { name: "大正", start: new Date(1912, 6, 30) },
  { name: "明治", start: new Date(1868, 0, 25) },
] as const;

export function toDate(parts: DateParts): Date {
  return new Date(parts.year, parts.month - 1, parts.day);
}

export function toDateParts(date: Date): DateParts {
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
  };
}

export function formatISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function daysBetween(from: Date, to: Date): number {
  const a = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const b = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function yearsAndMonthsSince(from: Date, to: Date = new Date()): {
  years: number;
  months: number;
  totalMonths: number;
} {
  let years = to.getFullYear() - from.getFullYear();
  let months = to.getMonth() - from.getMonth();
  if (to.getDate() < from.getDate()) months -= 1;
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  return { years: Math.max(0, years), months: Math.max(0, months), totalMonths: years * 12 + months };
}

export function wouldBeAge(birth: DateParts, today: Date = new Date()): number {
  const b = toDate(birth);
  let age = today.getFullYear() - b.getFullYear();
  const m = today.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < b.getDate())) age -= 1;
  return Math.max(0, age);
}

export function toWareki(parts: DateParts): string {
  const date = toDate(parts);
  for (const era of WAREKI_ERAS) {
    if (date >= era.start) {
      const year = date.getFullYear() - era.start.getFullYear() + 1;
      const yearLabel = year === 1 ? "元" : String(year);
      return `${era.name}${yearLabel}年${parts.month}月${parts.day}日`;
    }
  }
  return `${parts.year}年${parts.month}月${parts.day}日`;
}

export function formatDateJa(parts: DateParts): string {
  return `${parts.year}年${parts.month}月${parts.day}日（${toWareki(parts)}）`;
}

export function formatDateJaPlain(parts: DateParts): string {
  return `${parts.year}年${parts.month}月${parts.day}日`;
}

export function formatDateEn(parts: DateParts): string {
  const d = toDate(parts);
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function formatDotDate(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === "string" ? parseISODate(isoOrDate.slice(0, 10)) : isoOrDate;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}.${m}.${day}`;
}

/** Next monthly memorial day (same day-of-month as death date). */
export function nextMonthlyMemorial(death: DateParts, from: Date = new Date()): Date {
  const today = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  let candidate = new Date(today.getFullYear(), today.getMonth(), death.day);
  if (candidate <= today) {
    candidate = new Date(today.getFullYear(), today.getMonth() + 1, death.day);
  }
  // Handle short months (e.g. day 31)
  if (candidate.getDate() !== death.day) {
    candidate = new Date(candidate.getFullYear(), candidate.getMonth() + 1, 0);
  }
  return candidate;
}

/** Next annual death anniversary. */
export function nextAnniversary(death: DateParts, from: Date = new Date()): Date {
  const today = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  let candidate = new Date(today.getFullYear(), death.month - 1, death.day);
  if (candidate <= today) {
    candidate = new Date(today.getFullYear() + 1, death.month - 1, death.day);
  }
  if (candidate.getDate() !== death.day) {
    candidate = new Date(candidate.getFullYear(), candidate.getMonth() + 1, 0);
  }
  return candidate;
}

/** Obon approx: Aug 13 (common modern date). */
export function nextObon(from: Date = new Date()): Date {
  const today = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  let d = new Date(today.getFullYear(), 7, 13);
  if (d <= today) d = new Date(today.getFullYear() + 1, 7, 13);
  return d;
}

/** Approximate next Higan (spring Mar 20 / autumn Sep 23). */
export function nextHigan(from: Date = new Date()): Date {
  const today = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const year = today.getFullYear();
  const candidates = [
    new Date(year, 2, 20),
    new Date(year, 8, 23),
    new Date(year + 1, 2, 20),
  ];
  return candidates.find((d) => d > today) ?? candidates[2];
}
