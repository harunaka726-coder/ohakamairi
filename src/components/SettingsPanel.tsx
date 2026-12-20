"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  CalendarPlus,
  ChevronDown,
  Download,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { t } from "@/i18n";
import { track } from "@/lib/analytics";
import {
  restorePremium,
  startPremiumCheckout,
  startTipCheckout,
} from "@/lib/checkout";
import { buildIcs, downloadIcs, memorialIcsEvents } from "@/lib/ics";
import { LEGAL_URLS } from "@/lib/legal";
import { PREMIUM_PLACEHOLDER } from "@/lib/premium";
import type { AppSettings, GraveProfile, Locale } from "@/lib/types";

const TIP_AMOUNTS = [300, 500, 1000] as const;

export function SettingsPanel({
  settings,
  graves,
  activeGrave,
  onLocale,
  onNotifications,
  onBackup,
  onBackupProfile,
  onRestore,
  onPremiumRestored,
  onClearAllData,
  onAddGrave,
  onEditGrave,
  onDeleteGrave,
  onSelectGrave,
}: {
  settings: AppSettings;
  graves: GraveProfile[];
  activeGrave: GraveProfile | null;
  onLocale: (l: Locale) => void;
  onNotifications: (enabled: boolean) => void;
  onBackup: () => void;
  onBackupProfile: () => void;
  onRestore: (file: File) => Promise<boolean>;
  onPremiumRestored: () => void;
  onClearAllData: () => void;
  onAddGrave: () => void;
  onEditGrave: (id: string) => void;
  onDeleteGrave: (id: string) => void;
  onSelectGrave: (id: string) => void;
}) {
  const dict = t(settings.locale);
  const fileRef = useRef<HTMLInputElement>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [dataOpen, setDataOpen] = useState(false);

  const [busy, setBusy] = useState<string | null>(null);
  const [restoreEmail, setRestoreEmail] = useState("");

  useEffect(() => {
    // Returning from Stripe via the back button restores this page from bfcache.
    const reset = () => setBusy(null);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  const flash = (msg: string, ms = 2200) => {
    setToast(msg);
    setTimeout(() => setToast(null), ms);
  };

  const runCheckout = async (key: string, start: () => Promise<void>) => {
    setBusy(key);
    try {
      await start();
    } catch {
      setBusy(null);
      flash(dict.checkoutFailed, 4000);
    }
  };

  const submitRestore = async () => {
    const email = restoreEmail.trim();
    if (!email) return;
    setBusy("restore");
    try {
      const ok = await restorePremium(email);
      if (ok) {
        onPremiumRestored();
        flash(dict.premiumUnlocked, 3500);
      } else {
        flash(dict.restoreNotFound, 4000);
      }
    } catch {
      flash(dict.restoreFailed, 4000);
    } finally {
      setBusy(null);
    }
  };

  const setNotify = async (enabled: boolean) => {
    if (!enabled) {
      onNotifications(false);
      return;
    }
    if (!("Notification" in window)) {
      onNotifications(false);
      return;
    }
    const perm = await Notification.requestPermission();
    const ok = perm === "granted";
    onNotifications(ok);
    if (ok) {
      new Notification(dict.appShortName, {
        body:
          settings.locale === "ja"
            ? "忌日・年忌の当日と前日に、そっとお知らせします。"
            : "Gentle reminders on and before memorial rites.",
        silent: true,
      });
      const { checkMemorialNotifications } = await import(
        "@/lib/notifications"
      );
      checkMemorialNotifications(graves, settings.locale, true);
    }
  };

  const downloadCalendar = () => {
    if (!activeGrave) return;
    const events = memorialIcsEvents(
      activeGrave.nickname || activeGrave.name,
      activeGrave.deathDate,
      settings.locale,
      activeGrave.milestoneMode
    );
    const ics = buildIcs(events, dict.appName);
    downloadIcs(ics, `memorial-${activeGrave.name}.ics`);
    track("ics_downloaded");
    flash(dict.backupDone);
  };

  const privacyUrl =
    settings.locale === "ja" ? LEGAL_URLS.privacyJa : LEGAL_URLS.privacyEn;
  const termsUrl =
    settings.locale === "ja" ? LEGAL_URLS.termsJa : LEGAL_URLS.termsEn;
  const contactUrl =
    settings.locale === "ja" ? LEGAL_URLS.contactJa : LEGAL_URLS.contactEn;

  return (
    <div className="animate-fade-in space-y-8 pb-8">
      {toast && (
        <p
          role="status"
          className="fixed inset-x-4 bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-50 mx-auto max-w-md rounded-md border border-line bg-bg-soft px-3 py-3 text-center font-serif text-base tracking-wide text-ink-muted"
        >
          {toast}
        </p>
      )}

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-sans text-sm tracking-wide text-ink-faint">
            {dict.spacesSection}
          </h3>
          <button
            type="button"
            onClick={onAddGrave}
            className="tap-target flex items-center justify-center text-accent hover:text-ink"
            aria-label={dict.addGrave}
            title={dict.addGrave}
          >
            <Plus size={22} strokeWidth={1.5} />
          </button>
        </div>
        <div className="space-y-2">
          {graves.map((g) => (
            <div
              key={g.id}
              className={`flex items-center gap-1 rounded-md ${
                activeGrave?.id === g.id
                  ? "bg-bg-soft ring-1 ring-accent"
                  : "border border-line"
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectGrave(g.id)}
                className="tap-target min-w-0 flex-1 px-3 py-3.5 text-left font-sans text-base"
              >
                <span className="block truncate">{g.nickname || g.name}</span>
                <span className="block text-sm text-ink-faint">
                  {g.relationship}
                </span>
              </button>
              <button
                type="button"
                className="tap-target px-2 text-ink-muted hover:text-ink"
                aria-label={dict.formEdit}
                onClick={() => onEditGrave(g.id)}
              >
                <Pencil size={16} strokeWidth={1.5} />
              </button>
              <button
                type="button"
                className="tap-target px-2 pr-3 text-ink-muted hover:text-ink"
                aria-label={dict.deleteGrave}
                onClick={() => {
                  if (confirm(dict.confirmDelete)) onDeleteGrave(g.id);
                }}
              >
                <Trash2 size={16} strokeWidth={1.5} />
              </button>
            </div>
          ))}
          {graves.length === 0 && (
            <p className="font-sans text-sm text-ink-faint">
              {settings.locale === "ja"
                ? "まだ空間がありません。＋から追加できます。"
                : "No spaces yet. Tap + to add one."}
            </p>
          )}
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="font-sans text-sm text-ink-muted">{dict.language}</h3>
        <div className="flex gap-2">
          {(["ja", "en"] as Locale[]).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => onLocale(l)}
              className={`tap-target rounded-md px-4 py-2 font-sans text-sm ${
                settings.locale === l
                  ? "bg-accent text-paper"
                  : "border border-line text-ink-muted"
              }`}
            >
              {l === "ja" ? "日本語" : "English"}
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3 rounded-md border border-line px-3 py-3">
          <span className="font-sans text-base text-ink-muted">
            {dict.notifications}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={settings.notificationsEnabled}
            onClick={() => setNotify(!settings.notificationsEnabled)}
            className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
              settings.notificationsEnabled ? "bg-accent" : "bg-stone"
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-paper transition-transform ${
                settings.notificationsEnabled ? "translate-x-5" : ""
              }`}
            />
          </button>
        </div>
        <ActionBtn
          icon={<CalendarPlus size={16} strokeWidth={1.5} />}
          onClick={downloadCalendar}
        >
          {dict.downloadIcs}
        </ActionBtn>
        <Link
          href="/help"
          className="tap-target flex w-full items-center gap-2 rounded-md border border-line px-3 py-3.5 font-sans text-base text-ink-muted transition hover:border-accent hover:text-ink"
        >
          {dict.helpLink}
        </Link>
      </section>

      <section className="overflow-hidden rounded-md border border-line">
        <button
          type="button"
          onClick={() => setDataOpen((v) => !v)}
          className="tap-target flex w-full items-center justify-between px-4 py-3.5 text-left font-sans text-base text-ink"
        >
          <span>{dict.dataSection}</span>
          <ChevronDown
            size={18}
            className={`text-ink-faint transition ${dataOpen ? "rotate-180" : ""}`}
          />
        </button>
        {dataOpen && (
          <div className="space-y-2 border-t border-line px-3 pb-3 pt-2">
            <ActionBtn
              icon={<Download size={16} />}
              onClick={() => {
                onBackup();
                flash(dict.backupDone);
              }}
            >
              {dict.backup}
            </ActionBtn>
            <ActionBtn icon={<Download size={16} />} onClick={onBackupProfile}>
              {dict.exportProfile}
            </ActionBtn>
            <ActionBtn
              icon={<Upload size={16} />}
              onClick={() => fileRef.current?.click()}
            >
              {dict.restore}
            </ActionBtn>
            <ActionBtn
              icon={<Trash2 size={16} />}
              onClick={() => {
                if (confirm(dict.confirmClearAll)) {
                  onClearAllData();
                  flash(dict.clearAllDone);
                }
              }}
            >
              {dict.clearAllData}
            </ActionBtn>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const ok = await onRestore(file);
                flash(ok ? dict.restoreSuccess : dict.restoreError);
                e.target.value = "";
              }}
            />
          </div>
        )}
      </section>

      <section className="space-y-3 border-t border-line pt-8">
        <h3 className="font-serif text-base tracking-wider text-ink">
          {dict.premiumTitle}
        </h3>
        <ul className="space-y-1 font-sans text-sm text-ink-muted">
          {(settings.locale === "ja"
            ? PREMIUM_PLACEHOLDER.featuresJa
            : PREMIUM_PLACEHOLDER.featuresEn
          ).map((f) => (
            <li key={f}>· {f}</li>
          ))}
        </ul>
        {settings.premiumUnlocked ? (
          <p className="font-serif text-sm tracking-wide text-accent">
            {dict.premiumActive}
          </p>
        ) : (
          <>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() =>
                runCheckout("premium", () => startPremiumCheckout())
              }
              className="tap-target w-full rounded-md bg-accent px-4 py-3.5 font-sans text-base tracking-wide text-paper transition hover:bg-ink disabled:opacity-60"
            >
              {busy === "premium" ? "…" : dict.premiumBuy}
            </button>
            <form
              className="space-y-2 pt-2"
              onSubmit={(e) => {
                e.preventDefault();
                void submitRestore();
              }}
            >
              <p className="font-sans text-sm text-ink-muted">
                {dict.restoreTitle}
              </p>
              <p className="font-sans text-xs text-ink-faint">
                {dict.restoreHint}
              </p>
              <div className="flex gap-2">
                <input
                  type="email"
                  required
                  autoComplete="email"
                  inputMode="email"
                  value={restoreEmail}
                  onChange={(e) => setRestoreEmail(e.target.value)}
                  placeholder={dict.restoreEmailPlaceholder}
                  className="tap-target min-w-0 flex-1 rounded-md border border-line bg-paper px-3 font-sans text-base text-ink outline-none focus:border-accent"
                />
                <button
                  type="submit"
                  disabled={busy !== null}
                  className="tap-target shrink-0 rounded-md border border-line px-4 font-sans text-sm text-ink-muted transition hover:border-accent hover:text-ink disabled:opacity-60"
                >
                  {busy === "restore" ? "…" : dict.restoreAction}
                </button>
              </div>
            </form>
          </>
        )}
      </section>

      <section className="space-y-3 border-t border-line pt-8">
        <h3 className="font-serif text-base tracking-wider text-ink">
          {dict.tipTitle}
        </h3>
        <p className="font-sans text-sm leading-relaxed text-ink-muted">
          {dict.tipBody}
        </p>
        <div className="grid grid-cols-3 gap-2">
          {TIP_AMOUNTS.map((amount) => (
            <button
              key={amount}
              type="button"
              disabled={busy !== null}
              onClick={() =>
                runCheckout(`tip-${amount}`, () => startTipCheckout(amount))
              }
              className="tap-target rounded-md border border-line px-2 py-3 font-sans text-base text-ink-muted transition hover:border-accent hover:text-ink disabled:opacity-60"
            >
              {busy === `tip-${amount}` ? "…" : `¥${amount.toLocaleString("ja-JP")}`}
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-2 border-t border-line pt-6">
        <h3 className="mb-1 font-sans text-sm tracking-wide text-ink-faint">
          {dict.legalSection}
        </h3>
        <a
          href={privacyUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="tap-target flex w-full items-center rounded-md border border-line px-3 py-3.5 font-sans text-base text-ink-muted transition hover:border-accent hover:text-ink"
        >
          {dict.privacyLink}
        </a>
        <a
          href={termsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="tap-target flex w-full items-center rounded-md border border-line px-3 py-3.5 font-sans text-base text-ink-muted transition hover:border-accent hover:text-ink"
        >
          {dict.termsLink}
        </a>
        <a
          href={contactUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="tap-target flex w-full items-center rounded-md border border-line px-3 py-3.5 font-sans text-base text-ink-muted transition hover:border-accent hover:text-ink"
        >
          {dict.contactLink}
        </a>
        <a
          href={LEGAL_URLS.tokushoho}
          target="_blank"
          rel="noopener noreferrer"
          className="tap-target flex w-full items-center rounded-md border border-line px-3 py-3.5 font-sans text-base text-ink-muted transition hover:border-accent hover:text-ink"
        >
          {dict.tokushohoLink}
        </a>
      </section>
    </div>
  );
}

function ActionBtn({
  children,
  onClick,
  icon,
}: {
  children: React.ReactNode;
  onClick: () => void;
  icon?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="tap-target flex w-full items-center gap-2 rounded-md border border-line px-3 py-3.5 text-left font-sans text-base text-ink-muted transition hover:border-accent hover:text-ink"
    >
      {icon && <span className="text-accent">{icon}</span>}
      <span>{children}</span>
    </button>
  );
}
