"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Flower2, Hand, Leaf, Sparkles } from "lucide-react";
import { fill, t } from "@/i18n";
import { useAppStore } from "@/hooks/useAppStore";
import { softHaptic } from "@/lib/haptic";
import { daysSinceCare } from "@/lib/memorial";
import { checkMemorialNotifications } from "@/lib/notifications";
import { seasonClassName } from "@/lib/season";
import type { Locale, VisitLog } from "@/lib/types";
import { BottomNav, HelpQuestionLink } from "./BottomNav";
import { DayDetailModal } from "./DayDetailModal";
import { FeedbackToast } from "./FeedbackToast";
import { FirstVisitGuide } from "./FirstVisitGuide";
import { GraveScene, type GraveSceneHandle } from "./GraveScene";
import { MemorialCounter } from "./MemorialCounter";
import { OfferingPicker } from "./OfferingPicker";
import { Onboarding } from "./Onboarding";
import { ProfileForm } from "./ProfileForm";
import { SettingsPanel } from "./SettingsPanel";
import { ShareCard } from "./ShareCard";
import { VisitCalendar } from "./VisitCalendar";
import { VisitTimeline } from "./VisitTimeline";

type Tab = "garden" | "log" | "settings";
type Screen = "main" | "create" | "edit";

export function AppShell() {
  const store = useAppStore();
  const [tab, setTab] = useState<Tab>("garden");
  const [screen, setScreen] = useState<Screen>("main");
  const [toast, setToast] = useState<string | null>(null);
  const [offerOpen, setOfferOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [visitMemo, setVisitMemo] = useState("");
  const [dayDetail, setDayDetail] = useState<{
    date: string;
    log: VisitLog | null;
  } | null>(null);
  const sceneRef = useRef<GraveSceneHandle>(null);

  const locale: Locale = store.settings?.locale ?? "ja";
  const dict = t(locale);

  const flash = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2000);
  }, []);

  const goMain = (nextTab: Tab) => {
    setScreen("main");
    setTab(nextTab);
  };

  const backToSettings = () => {
    setScreen("main");
    setTab("settings");
  };

  const captureAfterCare = useCallback(async () => {
    const snap = await sceneRef.current?.captureSnapshot();
    if (snap) store.attachVisitSnapshot(snap);
  }, [store]);

  useEffect(() => {
    if (!store.hydrated) return;
    checkMemorialNotifications(
      store.graves,
      locale,
      store.settings.notificationsEnabled
    );
  }, [
    store.hydrated,
    store.graves,
    store.settings.notificationsEnabled,
    locale,
  ]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const q = new URLSearchParams(window.location.search).get("tab");
    if (q === "log" || q === "settings" || q === "garden") {
      setTab(q);
      setScreen("main");
    }
  }, []);

  if (!store.hydrated) {
    return (
      <div className="flex min-h-dvh items-center justify-center font-serif text-sm tracking-wider text-ink-faint">
        …
      </div>
    );
  }

  const seasonClass = seasonClassName();
  const needsOnboarding =
    !store.settings.hasSeenOnboarding && store.graves.length === 0;
  const showFooter = !(needsOnboarding && screen === "main");
  const premium = store.settings.premiumUnlocked;
  const showSpaceSwitch = premium && store.graves.length > 1;

  const since = store.activeGrave
    ? daysSinceCare(
        store.activeGrave.lastCleanedAt || store.activeGrave.lastPolishedAt,
        new Date(),
        store.activeGrave.debugExtraDays ?? 0
      )
    : null;

  return (
    <div className={`min-h-dvh bg-bg ${seasonClass}`}>
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pt-4 sm:max-w-lg sm:px-6">
        <header className="relative mb-4 text-center">
          <h1 className="font-serif text-lg tracking-wider text-ink sm:text-xl">
            {dict.appShortName}
          </h1>
          <p className="mt-1 font-serif text-xs tracking-wider text-ink-muted">
            {dict.tagline}
          </p>
          {screen === "main" && !needsOnboarding && (
            <div className="absolute right-0 top-0">
              <HelpQuestionLink locale={locale} />
            </div>
          )}
        </header>

        <main className="animate-fade-in flex-1 pb-28">
          {needsOnboarding && screen === "main" && (
            <Onboarding
              locale={locale}
              onLocale={store.setLocale}
              onSample={() => {
                store.loadSample();
                setTab("garden");
              }}
              onCreate={() => setScreen("create")}
            />
          )}

          {screen === "create" && (
            <ProfileForm
              locale={locale}
              premiumUnlocked={premium}
              onCancel={store.graves.length > 0 ? backToSettings : undefined}
              onSubmit={(data) => {
                const result = store.createGrave(data);
                if (!result.ok) {
                  flash(
                    result.error === "quota"
                      ? dict.saveFailedQuota
                      : result.error === "limit"
                        ? dict.saveFailedLimit
                        : dict.saveFailed
                  );
                  return;
                }
                flash(dict.saveSuccess);
                setScreen("main");
                setTab("garden");
              }}
            />
          )}

          {screen === "edit" && store.activeGrave && (
            <ProfileForm
              locale={locale}
              premiumUnlocked={premium}
              initial={store.activeGrave}
              onCancel={backToSettings}
              onSubmit={(data) => {
                store.updateGrave(store.activeGrave!.id, data);
                flash(dict.saveSuccess);
                backToSettings();
              }}
            />
          )}

          {screen === "main" && !needsOnboarding && store.activeGrave && (
            <>
              {tab === "garden" && (
                <div className="space-y-8">
                  {showSpaceSwitch && (
                    <div className="flex flex-wrap justify-center gap-2">
                      {store.graves.map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => store.setActiveGrave(g.id)}
                          className={`tap-target rounded-md px-3.5 py-2 font-sans text-sm ${
                            store.activeGrave?.id === g.id
                              ? "bg-accent text-paper"
                              : "border border-line text-ink-muted"
                          }`}
                        >
                          {g.nickname || g.name}
                        </button>
                      ))}
                    </div>
                  )}

                  <GraveScene
                    ref={sceneRef}
                    key={`${store.activeGrave.id}-${store.activeGrave.photosBase64?.length ?? 0}-${store.activeGrave.sitePhotoBase64 ? 1 : 0}-${tab}`}
                    grave={store.activeGrave}
                    offerings={store.activeOfferings}
                    locale={locale}
                    onCleaned={() => {
                      softHaptic(15);
                      store.cleanWeeds(
                        locale === "ja" ? "草を取りました" : "cleared weeds"
                      );
                      void captureAfterCare();
                    }}
                    onPolished={() => {
                      softHaptic(15);
                      store.polishStone(
                        locale === "ja" ? "お掃除しました" : "cleaned"
                      );
                      void captureAfterCare();
                      flash(dict.polishedFeedback);
                    }}
                    onTidy={(id) => {
                      store.tidyOffering(
                        id,
                        locale === "ja" ? "下げました" : "put away"
                      );
                      flash(dict.tidiedFeedback);
                    }}
                    onMoveOffering={(id, x, y) => store.moveOffering(id, x, y)}
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <QuietAction
                      icon={<Flower2 size={18} strokeWidth={1.5} />}
                      label={dict.placeOffering}
                      onClick={() => setOfferOpen(true)}
                    />
                    <QuietAction
                      icon={<Leaf size={18} strokeWidth={1.5} />}
                      label={dict.cleanWeeds}
                      onClick={() => {
                        softHaptic(15);
                        sceneRef.current?.playAirClear();
                        store.cleanWeeds(
                          locale === "ja" ? "草を取りました" : "cleared weeds"
                        );
                        void captureAfterCare();
                      }}
                    />
                    <QuietAction
                      icon={<Hand size={18} strokeWidth={1.5} />}
                      label={dict.polish}
                      onClick={() => {
                        softHaptic(15);
                        store.polishStone(
                          locale === "ja" ? "お掃除しました" : "cleaned"
                        );
                        void captureAfterCare();
                        flash(dict.polishedFeedback);
                      }}
                    />
                    <QuietAction
                      icon={<Sparkles size={18} strokeWidth={1.5} />}
                      label={dict.generateShare}
                      onClick={() => setShareOpen(true)}
                    />
                  </div>

                  <div className="space-y-3 border-t border-line pt-6">
                    <label className="block font-sans text-sm text-ink-muted">
                      {dict.visitMemo}
                      <textarea
                        value={visitMemo}
                        onChange={(e) => setVisitMemo(e.target.value)}
                        placeholder={dict.visitMemoPlaceholder}
                        rows={3}
                        className="mt-2 w-full resize-none rounded-md border border-line bg-paper px-3 py-3 font-sans text-base text-ink outline-none focus:border-accent"
                      />
                    </label>
                    <button
                      type="button"
                      className="tap-target flex w-full items-center justify-center gap-2 rounded-md border border-line bg-paper py-3 font-sans text-base text-ink-muted hover:bg-bg-soft"
                      onClick={async () => {
                        const snap = await sceneRef.current?.captureSnapshot();
                        const result = store.saveVisitMemo(
                          visitMemo,
                          snap ?? undefined
                        );
                        if (result.ok) {
                          setVisitMemo("");
                          flash(dict.visitMemoSaved);
                        } else if (result.error === "quota") {
                          flash(dict.saveFailedQuota);
                        } else {
                          flash(dict.saveFailed);
                        }
                      }}
                    >
                      {dict.visitMemoSave}
                    </button>
                  </div>

                  <MemorialCounter
                    grave={store.activeGrave}
                    locale={locale}
                  />

                  <p className="text-center font-serif text-sm tracking-wide text-ink-faint">
                    {since == null
                      ? dict.neverCared
                      : fill(dict.daysSinceCare, { days: since })}
                  </p>

                  <div className="flex justify-end gap-3 pt-1 opacity-30 hover:opacity-80">
                    <button
                      type="button"
                      className="font-sans text-xs text-ink-faint underline"
                      onClick={() => store.addDebugDays(3)}
                    >
                      {dict.debugDays} +3
                    </button>
                    <button
                      type="button"
                      className="font-sans text-xs text-ink-faint underline"
                      onClick={() => store.resetDebugDays()}
                    >
                      {dict.debugReset}
                    </button>
                  </div>
                </div>
              )}

              {tab === "log" && (
                <div className="space-y-10">
                  <VisitCalendar
                    logs={store.activeLogs}
                    grave={store.activeGrave}
                    locale={locale}
                    onDayClick={(date, log) =>
                      setDayDetail({ date, log: log ?? null })
                    }
                  />
                  <VisitTimeline
                    logs={store.activeLogs}
                    grave={store.activeGrave}
                    locale={locale}
                  />
                </div>
              )}

              {tab === "settings" && (
                <SettingsPanel
                  settings={store.settings}
                  graves={store.graves}
                  activeGrave={store.activeGrave}
                  onLocale={store.setLocale}
                  onNotifications={(enabled) =>
                    store.updateSettings({ notificationsEnabled: enabled })
                  }
                  onBackup={store.backup}
                  onBackupProfile={store.backupProfile}
                  onRestore={store.restore}
                  onClearAllData={() => {
                    store.clearAllData();
                    setScreen("main");
                    setTab("garden");
                  }}
                  onAddGrave={() => setScreen("create")}
                  onEditGrave={(id) => {
                    store.setActiveGrave(id);
                    setScreen("edit");
                  }}
                  onDeleteGrave={(id) => {
                    store.deleteGrave(id);
                  }}
                  onSelectGrave={store.setActiveGrave}
                />
              )}
            </>
          )}
        </main>

        {showFooter && (
          <BottomNav
            locale={locale}
            activeTab={screen === "main" ? tab : undefined}
            onTab={(next) => goMain(next)}
          />
        )}
      </div>

      {store.hydrated && !needsOnboarding && (
        <FirstVisitGuide locale={locale} />
      )}

      <OfferingPicker
        open={offerOpen}
        locale={locale}
        premiumUnlocked={premium}
        onClose={() => setOfferOpen(false)}
        onPlace={(presetId, memo, photo) => {
          const label = dict.offerings[presetId];
          const note =
            locale === "ja"
              ? `${label}をお供えしました${memo ? `（${memo}）` : ""}`
              : `placed ${label}${memo ? ` (${memo})` : ""}`;
          store.placeOffering(presetId, memo, photo, note);
          void (async () => {
            const snap = await sceneRef.current?.captureSnapshot();
            if (snap) store.attachVisitSnapshot(snap);
          })();
          flash(dict.offeredFeedback);
        }}
      />

      {store.activeGrave && shareOpen && (
        <ShareCard
          key={store.activeGrave.id}
          open={shareOpen}
          grave={store.activeGrave}
          offerings={store.activeOfferings}
          locale={locale}
          onClose={() => setShareOpen(false)}
        />
      )}

      <DayDetailModal
        open={!!dayDetail}
        date={dayDetail?.date ?? ""}
        log={dayDetail?.log ?? null}
        locale={locale}
        onClose={() => setDayDetail(null)}
      />

      <FeedbackToast message={toast} />
    </div>
  );
}

function QuietAction({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="tap-target flex items-center justify-center gap-2 rounded-md border border-line bg-paper px-3 py-3.5 font-sans text-base text-ink-muted transition hover:border-accent hover:text-ink"
    >
      <span className="text-accent">{icon}</span>
      <span>{label}</span>
    </button>
  );
}
