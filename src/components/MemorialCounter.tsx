"use client";

import { fill, t } from "@/i18n";
import { formatDateEn, formatDateJa, formatDotDate } from "@/lib/dates";
import { computeMemorialInfo } from "@/lib/memorial";
import type { GraveProfile, Locale } from "@/lib/types";

export function MemorialCounter({
  grave,
  locale,
}: {
  grave: GraveProfile;
  locale: Locale;
}) {
  const dict = t(locale);
  const info = computeMemorialInfo(
    grave.deathDate,
    grave.birthDate,
    grave.milestoneMode,
    locale
  );
  const deathLabel =
    locale === "ja"
      ? formatDateJa(grave.deathDate)
      : formatDateEn(grave.deathDate);

  return (
    <section className="animate-fade-in space-y-5 px-1 text-center">
      <div>
        <p className="font-serif text-3xl tracking-wider text-ink">
          {grave.nickname || grave.name}
        </p>
        {grave.nickname && (
          <p className="mt-1 font-sans text-base text-ink-muted">{grave.name}</p>
        )}
        {grave.kaimyo && (
          <p className="mt-1.5 font-serif text-base tracking-wider text-ink-muted">
            {grave.kaimyo}
          </p>
        )}
        <p className="mt-2 font-sans text-sm text-ink-faint">
          {grave.relationship} · {deathLabel}
        </p>
      </div>

      <p className="font-serif text-base tracking-wider text-ink-muted">
        {fill(dict.yearsMonths, { years: info.years, months: info.months })}
      </p>

      {info.wouldBeAge != null && (
        <p className="font-serif text-sm tracking-wide text-ink-faint">
          {fill(dict.wouldBeAge, { age: info.wouldBeAge })}
        </p>
      )}

      <div className="mx-auto grid max-w-sm gap-3 pt-2 text-left font-sans text-base">
        {info.nextMilestone && (
          <QuietRow
            label={fill(dict.nextMilestone, { label: info.nextMilestone.label })}
            value={`${formatDotDate(info.nextMilestone.date)} · ${fill(dict.daysLeft, { days: info.nextMilestone.daysLeft })}`}
          />
        )}
        <QuietRow
          label={dict.nextAnniversary}
          value={`${formatDotDate(info.nextAnniversary.date)} · ${fill(dict.daysLeft, { days: info.nextAnniversary.daysLeft })}`}
        />
        <QuietRow
          label={dict.nextMonthly}
          value={`${formatDotDate(info.nextMonthly.date)} · ${fill(dict.daysLeft, { days: info.nextMonthly.daysLeft })}`}
        />
      </div>
    </section>
  );
}

function QuietRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-line pb-2.5">
      <span className="text-ink-muted">{label}</span>
      <span className="shrink-0 text-ink">{value}</span>
    </div>
  );
}
