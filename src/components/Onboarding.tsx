"use client";

import { t } from "@/i18n";
import type { Locale } from "@/lib/types";

export function Onboarding({
  locale,
  onLocale,
  onSample,
  onCreate,
}: {
  locale: Locale;
  onLocale: (l: Locale) => void;
  onSample: () => void;
  onCreate: () => void;
}) {
  const dict = t(locale);

  return (
    <div className="animate-fade-in flex min-h-[70vh] flex-col justify-center px-2 py-10 text-center">
      <h1 className="font-serif text-3xl leading-relaxed tracking-wider text-ink">
        {dict.appShortName}
      </h1>
      <p className="mt-2 font-serif text-base tracking-wider text-ink-muted">
        {dict.tagline}
      </p>
      <p className="mx-auto mt-8 max-w-sm font-sans text-base leading-relaxed text-ink-faint">
        {dict.welcomeBody}
      </p>

      <div className="mx-auto mt-10 flex gap-2">
        <button
          type="button"
          onClick={() => onLocale("ja")}
          className={`tap-target rounded-md px-4 py-2 font-sans text-sm ${
            locale === "ja"
              ? "bg-accent text-paper"
              : "border border-line text-ink-muted"
          }`}
        >
          日本語
        </button>
        <button
          type="button"
          onClick={() => onLocale("en")}
          className={`tap-target rounded-md px-4 py-2 font-sans text-sm ${
            locale === "en"
              ? "bg-accent text-paper"
              : "border border-line text-ink-muted"
          }`}
        >
          English
        </button>
      </div>

      <div className="mx-auto mt-12 flex w-full max-w-xs flex-col gap-3">
        <button
          type="button"
          onClick={onSample}
          className="tap-target rounded-md bg-accent py-3.5 font-sans text-base text-paper transition hover:bg-accent/90"
        >
          {dict.trySample}
        </button>
        <button
          type="button"
          onClick={onCreate}
          className="tap-target rounded-md border border-line py-3.5 font-sans text-base text-ink-muted transition hover:bg-bg-soft"
        >
          {dict.createNew}
        </button>
      </div>
    </div>
  );
}
