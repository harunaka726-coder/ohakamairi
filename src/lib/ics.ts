import { formatISODate, nextAnniversary, nextHigan, nextObon } from "./dates";
import { JAPANESE_MILESTONES, milestoneDate } from "./memorial";
import { toDate } from "./dates";
import type { DateParts, MilestoneMode } from "./types";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function toIcsDate(d: Date): string {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
}

function escapeText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

export interface IcsEvent {
  uid: string;
  summary: string;
  description?: string;
  date: Date;
}

export function buildIcs(
  events: IcsEvent[],
  calName = "Pocket Memorial"
): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Pocket Memorial//JA",
    `X-WR-CALNAME:${escapeText(calName)}`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];

  for (const ev of events) {
    const day = toIcsDate(ev.date);
    lines.push(
      "BEGIN:VEVENT",
      `UID:${ev.uid}`,
      `DTSTAMP:${toIcsDate(new Date())}T000000Z`,
      `DTSTART;VALUE=DATE:${day}`,
      `DTEND;VALUE=DATE:${day}`,
      `SUMMARY:${escapeText(ev.summary)}`,
      ev.description ? `DESCRIPTION:${escapeText(ev.description)}` : "",
      "END:VEVENT"
    );
  }

  lines.push("END:VCALENDAR");
  return lines.filter(Boolean).join("\r\n");
}

export function memorialIcsEvents(
  name: string,
  death: DateParts,
  locale: "ja" | "en",
  mode: MilestoneMode = "japanese"
): IcsEvent[] {
  const anni = nextAnniversary(death);
  const obon = nextObon();
  const higan = nextHigan();
  const year = new Date().getFullYear();
  const deathDate = toDate(death);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const events: IcsEvent[] = [
    {
      uid: `anni-${formatISODate(anni)}@pocket-memorial`,
      summary:
        locale === "ja" ? `${name}さんの命日` : `${name}'s memorial day`,
      description:
        locale === "ja"
          ? "静かに想いを寄せる日です。"
          : "A quiet day to remember.",
      date: anni,
    },
    {
      uid: `obon-${year}@pocket-memorial`,
      summary: locale === "ja" ? "お盆" : "Obon",
      date: obon,
    },
    {
      uid: `higan-${formatISODate(higan)}@pocket-memorial`,
      summary: locale === "ja" ? "お彼岸" : "Higan (equinox)",
      date: higan,
    },
  ];

  if (mode === "japanese") {
    for (const def of JAPANESE_MILESTONES) {
      const date = milestoneDate(deathDate, def);
      const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
      // Include past-year nenki only if still upcoming within ~2 years, and all future kichu/nenki from death
      if (day < today && def.kind === "kichu") continue;
      if (day < today && def.kind === "nenki") {
        // skip past nenki
        continue;
      }
      const label = locale === "ja" ? def.labelJa : def.labelEn;
      events.push({
        uid: `rite-${def.id}-${formatISODate(day)}@pocket-memorial`,
        summary:
          locale === "ja" ? `${name}さんの${label}` : `${label} — ${name}`,
        description:
          def.kind === "kichu"
            ? locale === "ja"
              ? "忌日法要"
              : "Mourning-period rite"
            : locale === "ja"
              ? "年忌法要"
              : "Memorial anniversary rite",
        date: day,
      });
    }
  }

  return events;
}

export function downloadIcs(content: string, filename: string): void {
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
