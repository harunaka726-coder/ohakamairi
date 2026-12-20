"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { t } from "@/i18n";
import { useAppStore } from "@/hooks/useAppStore";
import { verifyPremiumSession } from "@/lib/checkout";
import { softHaptic } from "@/lib/haptic";
import { checkMemorialNotifications } from "@/lib/notifications";
import type { Locale, VisitLog } from "@/lib/types";
import { DayDetailModal } from "./DayDetailModal";
import { FeedbackToast } from "./FeedbackToast";
import { FirstVisitGuide } from "./FirstVisitGuide";
import {
  MemorialGarden,
  type MemorialGardenHandle,
} from "./MemorialGarden";
import { OfferingPicker } from "./OfferingPicker";
import { Onboarding } from "./Onboarding";
import { ProfileForm } from "./ProfileForm";
import { SettingsPanel } from "./SettingsPanel";
import { ShareCard } from "./ShareCard";
import { SiteCopyright } from "./SiteCopyright";
import { VisitCalendar } from "./VisitCalendar";
import { VisitTimeline } from "./VisitTimeline";

type Tab = "garden" | "log" | "settings";
type Screen = "main" | "create" | "edit";

export function AppShell({ about }: { about?: React.ReactNode }) {
  const store = useAppStore();
  const [tab, setTab] = useState<Tab>("garden");
  const [screen, setScreen] = useState<Screen>("main");
  const [toast, setToast] = useState<string | null>(null);
  const [offerOpen, setOfferOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareSnap, setShareSnap] = useState<string | null | undefined>(
    undefined
  );
  const [dayDetail, setDayDetail] = useState<{
    date: string;
    log: VisitLog | null;
  } | null>(null);
  const sceneRef = useRef<MemorialGardenHandle>(null);

  const locale: Locale = store.settings?.locale ?? "ja";
  const dict = t(locale);

  const flash = useCallback((msg: string, ms = 2000) => {
    setToast(msg);
    setTimeout(() => setToast(null), ms);
  }, []);

  const goMain = (nextTab: Tab) => {
    setScreen("main");
    setTab(nextTab);
  };

  const backToSettings = () => {
    setScreen("main");
    setTab("settings");
  };

  const backToGarden = () => {
    setScreen("main");
    setTab("garden");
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

  const returnHandled = useRef(false);
  const { hydrated, unlockPremium } = store;
  useEffect(() => {
    if (!hydrated || returnHandled.current) return;
    returnHandled.current = true;
    const params = new URLSearchParams(window.location.search);
    const checkout = params.get("checkout");
    const sessionId = params.get("session_id");
    const tip = params.get("tip");
    if (!checkout && !tip) return;

    const url = new URL(window.location.href);
    ["checkout", "session_id", "tip"].forEach((k) => url.searchParams.delete(k));
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);

    if (tip === "thanks") {
      flash(dict.tipThanks, 4000);
      return;
    }
    if (checkout === "success" && sessionId) {
      verifyPremiumSession(sessionId)
        .then((ok) => {
          if (ok) {
            unlockPremium();
            flash(dict.premiumUnlocked, 3500);
          } else {
            flash(dict.premiumVerifyFailed, 5000);
          }
        })
        .catch(() => flash(dict.premiumVerifyFailed, 5000));
    }
  }, [hydrated, unlockPremium, flash, dict]);

  if (!store.hydrated) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-bg font-serif text-sm tracking-wider text-ink-faint">
        …
        <div className="sr-only">{about}</div>
      </div>
    );
  }

  const needsOnboarding =
    !store.settings.hasSeenOnboarding && store.graves.length === 0;
  const premium = store.settings.premiumUnlocked;
  const showGarden =
    screen === "main" &&
    !needsOnboarding &&
    !!store.activeGrave &&
    tab === "garden";
  const showPanel =
    screen !== "main" ||
    needsOnboarding ||
    (screen === "main" && tab !== "garden") ||
    (screen === "main" && !store.activeGrave && !needsOnboarding);

  return (
    <div className="min-h-dvh bg-bg">
      {showGarden && store.activeGrave && (
        <MemorialGarden
          ref={sceneRef}
          key={`${store.activeGrave.id}-${store.activeGrave.style}-${store.activeGrave.photosBase64?.length ?? 0}-${store.activeGrave.sitePhotoBase64 ? 1 : 0}`}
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
          onOffer={() => setOfferOpen(true)}
          onOpenLog={() => goMain("log")}
          onOpenSettings={() => goMain("settings")}
          onPortraitChange={(x, y, scale) =>
            store.updateGrave(store.activeGrave!.id, {
              portraitX: x,
              portraitY: y,
              portraitScale: scale,
            })
          }
          graves={store.graves}
          onSelectGrave={(id) => store.setActiveGrave(id)}
          onShare={() => {
            const scene = sceneRef.current;
            setShareSnap(scene ? null : undefined);
            setShareOpen(true);
            void scene
              ?.captureSnapshot()
              .then((snap) => setShareSnap(snap ?? undefined));
          }}
        />
      )}

      {showPanel && (
        <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pt-4 sm:max-w-lg sm:px-6">
          {!needsOnboarding && screen === "main" && tab !== "garden" && (
            <header className="relative mb-5 flex items-center justify-between">
              <button
                type="button"
                onClick={backToGarden}
                className="tap-target flex items-center gap-1 font-sans text-sm text-ink-muted"
                aria-label={dict.backAria}
              >
                <ArrowLeft size={18} strokeWidth={1.4} />
              </button>
              <p className="font-sans text-[11px] tracking-[0.18em] text-ink-muted">
                {dict.appShortName}
              </p>
              <span className="w-10" />
            </header>
          )}

          {(needsOnboarding || screen === "main") &&
            screen === "main" &&
            needsOnboarding && (
              <header className="mb-4 text-center">
                <h1 className="font-serif text-lg tracking-wider text-ink sm:text-xl">
                  {dict.appShortName}
                </h1>
                <p className="mt-1 font-serif text-xs tracking-wider text-ink-muted">
                  {dict.tagline}
                </p>
              </header>
            )}

          <main className="animate-fade-in flex-1 pb-10">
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
                  const styleChanged = data.style !== store.activeGrave!.style;
                  store.updateGrave(
                    store.activeGrave!.id,
                    styleChanged
                      ? {
                          ...data,
                          portraitX: undefined,
                          portraitY: undefined,
                          portraitScale: undefined,
                        }
                      : data
                  );
                  flash(dict.saveSuccess);
                  backToSettings();
                }}
              />
            )}

            {screen === "main" && !needsOnboarding && store.activeGrave && (
              <>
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
                    onPremiumRestored={store.unlockPremium}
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
                    onSelectGrave={(id) => {
                      store.setActiveGrave(id);
                      setTab("garden");
                    }}
                  />
                )}
              </>
            )}

            {screen === "main" &&
              !needsOnboarding &&
              !store.activeGrave &&
              store.graves.length === 0 && (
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
          </main>

          {screen === "main" && (needsOnboarding || tab === "settings") && (
            <div className="pt-6">{about}</div>
          )}
          <SiteCopyright className="pb-8 pt-4" />
        </div>
      )}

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
          store.placeOffering(
            presetId,
            memo,
            photo,
            note,
            sceneRef.current?.offeringSlots(presetId)
          );
          void (async () => {
            // Let the new offering render and finish its settle animation
            await new Promise((r) => setTimeout(r, 900));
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
          snapshot={shareSnap}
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
