"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BottomNav } from "@/components/BottomNav";
import { t } from "@/i18n";
import { LEGAL_URLS } from "@/lib/legal";
import type { Locale } from "@/lib/types";
import { SiteCopyright } from "@/components/SiteCopyright";

export default function HelpPage() {
  const [locale, setLocale] = useState<Locale>("ja");

  useEffect(() => {
    try {
      const raw = localStorage.getItem("quiet-memorial-garden:v1");
      if (!raw) return;
      const data = JSON.parse(raw) as { settings?: { locale?: Locale } };
      if (data.settings?.locale === "en" || data.settings?.locale === "ja") {
        setLocale(data.settings.locale);
      }
    } catch {
      // ignore
    }
  }, []);

  const dict = t(locale);
  const privacyUrl =
    locale === "ja" ? LEGAL_URLS.privacyJa : LEGAL_URLS.privacyEn;
  const termsUrl = locale === "ja" ? LEGAL_URLS.termsJa : LEGAL_URLS.termsEn;
  const contactUrl =
    locale === "ja" ? LEGAL_URLS.contactJa : LEGAL_URLS.contactEn;

  return (
    <div className="min-h-dvh bg-bg">
      <div className="mx-auto w-full max-w-md px-4 pb-28 pt-6 sm:max-w-lg sm:px-6">
        <header className="mb-8 text-center">
          <p className="font-serif text-sm tracking-wider text-ink-faint">
            {dict.appShortName}
          </p>
          <h1 className="mt-2 font-serif text-2xl tracking-wider text-ink">
            {dict.helpTitle}
          </h1>
          <p className="mt-3 font-sans text-sm leading-relaxed text-ink-muted">
            {dict.helpIntro}
          </p>
        </header>

        <section className="space-y-3">
          <h2 className="font-serif text-lg tracking-wider text-ink">
            {dict.helpStepsTitle}
          </h2>
          <ol className="list-decimal space-y-3 pl-5 font-sans text-sm leading-relaxed text-ink-muted">
            {dict.helpSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>

        <section className="mt-10 space-y-4 border-t border-line pt-8">
          <h2 className="font-serif text-lg tracking-wider text-ink">
            {dict.faqTitle}
          </h2>
          {dict.faq.map((item) => (
            <details
              key={item.q}
              className="group border-b border-line pb-3 open:pb-4"
            >
              <summary className="cursor-pointer list-none font-sans text-base text-ink marker:content-none">
                <span className="flex items-start justify-between gap-3">
                  <span>{item.q}</span>
                  <span className="text-ink-faint transition group-open:rotate-45">
                    +
                  </span>
                </span>
              </summary>
              <p className="mt-2 font-sans text-sm leading-relaxed text-ink-muted">
                {item.a}
              </p>
            </details>
          ))}
        </section>

        <section className="mt-10 space-y-3 border-t border-line pt-6 text-center font-sans text-sm text-ink-muted">
          <Link
            href="/"
            className="inline-block text-accent underline-offset-4 hover:underline"
          >
            {locale === "ja" ? "お参りに戻る" : "Back to garden"}
          </Link>
          <p className="text-xs text-ink-faint">
            <a
              href={privacyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-line underline-offset-2"
            >
              {dict.privacyLink}
            </a>
            {" · "}
            <a
              href={termsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-line underline-offset-2"
            >
              {dict.termsLink}
            </a>
            {" · "}
            <a
              href={contactUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-line underline-offset-2"
            >
              {dict.contactLink}
            </a>
          </p>
        </section>

        <SiteCopyright className="pb-24 pt-8" />
      </div>

      <BottomNav locale={locale} />
    </div>
  );
}
