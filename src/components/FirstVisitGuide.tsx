"use client";

import { useEffect, useState } from "react";
import { t } from "@/i18n";
import { GUIDE_STORAGE_KEY } from "@/lib/legal";
import type { Locale } from "@/lib/types";

export function FirstVisitGuide({ locale }: { locale: Locale }) {
  const dict = t(locale);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(GUIDE_STORAGE_KEY) === "1") return;
      setOpen(true);
    } catch {
      setOpen(true);
    }
  }, []);

  const dismiss = () => {
    try {
      localStorage.setItem(GUIDE_STORAGE_KEY, "1");
    } catch {
      // ignore
    }
    setOpen(false);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/25 p-5">
      <div className="animate-fade-in w-full max-w-sm rounded-md border border-line bg-paper p-6 text-center">
        <h2 className="font-serif text-xl tracking-wider text-ink">
          {dict.guideTitle}
        </h2>
        <p className="mt-4 font-sans text-sm leading-relaxed text-ink-muted">
          {dict.guideBody}
        </p>
        <ul className="mt-5 space-y-2 text-left font-sans text-sm text-ink-muted">
          {dict.helpSteps.slice(0, 3).map((step) => (
            <li key={step} className="border-b border-line pb-2">
              {step}
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={dismiss}
          className="tap-target mt-6 w-full rounded-md bg-accent py-3 font-sans text-sm text-paper"
        >
          {dict.guideDismiss}
        </button>
      </div>
    </div>
  );
}
