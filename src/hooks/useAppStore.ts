"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { track } from "@/lib/analytics";
import { formatISODate } from "@/lib/dates";
import { canCreateGrave } from "@/lib/premium";
import { readPremiumFlag, writePremiumFlag } from "@/lib/premiumFlag";
import { applySampleToData } from "@/lib/sample";
import {
  exportJson,
  exportProfileOnly,
  isFullBackup,
  readJsonFile,
  uid,
} from "@/lib/storage";
import {
  getServerHydrated,
  getServerStoreSnapshot,
  getStoreSnapshot,
  isStoreHydrated,
  setStoreData,
  subscribeStore,
} from "@/lib/store";
import type {
  AppData,
  AppSettings,
  GraveProfile,
  Locale,
  OfferingItem,
  OfferingPresetId,
  SeasonTheme,
  VisitAction,
  VisitLog,
} from "@/lib/types";
import { DEFAULT_SETTINGS } from "@/lib/types";

export function useAppStore() {
  const data = useSyncExternalStore(
    subscribeStore,
    getStoreSnapshot,
    getServerStoreSnapshot
  );
  const hydrated = useSyncExternalStore(
    subscribeStore,
    isStoreHydrated,
    getServerHydrated
  );

  const persist = useCallback((next: AppData) => {
    return setStoreData({
      ...next,
      settings: { ...next.settings, premiumUnlocked: readPremiumFlag() },
    });
  }, []);

  const unlockPremium = useCallback(() => {
    writePremiumFlag();
    persist(getStoreSnapshot());
    track("premium_unlocked");
  }, [persist]);

  const settings = data.settings;

  const activeGrave = useMemo(() => {
    const id = data.settings.activeGraveId;
    return data.graves.find((g) => g.id === id) ?? data.graves[0] ?? null;
  }, [data]);

  const activeOfferings = useMemo(() => {
    if (!activeGrave) return [];
    return data.offerings.filter((o) => o.graveId === activeGrave.id);
  }, [data.offerings, activeGrave]);

  const activeLogs = useMemo(() => {
    if (!activeGrave) return [];
    return data.logs
      .filter((l) => l.graveId === activeGrave.id)
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [data.logs, activeGrave]);

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      persist({
        ...data,
        settings: { ...data.settings, ...patch },
      });
    },
    [data, persist]
  );

  const setLocale = useCallback(
    (locale: Locale) => updateSettings({ locale }),
    [updateSettings]
  );

  const loadSample = useCallback(() => {
    if (!data) return;
    const locale = data.settings.locale;
    const next = applySampleToData(data, locale);
    persist(next);
    track("grave_created", { sample: true });
  }, [data, persist]);

  const createGrave = useCallback(
    (
      input: Omit<
        GraveProfile,
        | "id"
        | "createdAt"
        | "updatedAt"
        | "lastCleanedAt"
        | "lastPolishedAt"
        | "debugExtraDays"
      >
    ): { ok: true; grave: GraveProfile } | { ok: false; error: string } => {
      if (!canCreateGrave(data.graves.length, data.settings.premiumUnlocked)) {
        return { ok: false, error: "limit" };
      }
      const now = new Date().toISOString();
      const grave: GraveProfile = {
        ...input,
        id: uid("grave"),
        createdAt: now,
        updatedAt: now,
        lastCleanedAt: now,
        lastPolishedAt: now,
        debugExtraDays: 0,
      };
      const result = persist({
        ...data,
        settings: {
          ...data.settings,
          activeGraveId: grave.id,
          hasSeenOnboarding: true,
        },
        graves: [...data.graves, grave],
      });
      if (!result.ok) return { ok: false, error: result.error };
      track("grave_created");
      return { ok: true, grave };
    },
    [data, persist]
  );

  const updateGrave = useCallback(
    (id: string, patch: Partial<GraveProfile>) => {
      if (!data) return;
      persist({
        ...data,
        graves: data.graves.map((g) =>
          g.id === id
            ? { ...g, ...patch, updatedAt: new Date().toISOString() }
            : g
        ),
      });
    },
    [data, persist]
  );

  const deleteGrave = useCallback(
    (id: string) => {
      if (!data) return;
      const gravesNext = data.graves.filter((g) => g.id !== id);
      persist({
        ...data,
        graves: gravesNext,
        offerings: data.offerings.filter((o) => o.graveId !== id),
        logs: data.logs.filter((l) => l.graveId !== id),
        settings: {
          ...data.settings,
          activeGraveId: gravesNext[0]?.id ?? null,
        },
      });
    },
    [data, persist]
  );

  const setActiveGrave = useCallback(
    (id: string) => updateSettings({ activeGraveId: id }),
    [updateSettings]
  );

  const appendLog = useCallback(
    (graveId: string, actions: VisitAction[], note: string) => {
      if (!data) return;
      const today = formatISODate(new Date());
      const existing = data.logs.find(
        (l) => l.graveId === graveId && l.date === today
      );
      let logsNext: VisitLog[];
      if (existing) {
        const mergedActions = Array.from(new Set([...existing.actions, ...actions]));
        const mergedNote =
          existing.note && note && !existing.note.includes(note)
            ? `${existing.note}、${note}`
            : existing.note || note;
        logsNext = data.logs.map((l) =>
          l.id === existing.id
            ? { ...l, actions: mergedActions, note: mergedNote }
            : l
        );
      } else {
        logsNext = [
          ...data.logs,
          {
            id: uid("log"),
            graveId,
            date: today,
            actions,
            note,
            createdAt: new Date().toISOString(),
          },
        ];
      }
      persist({ ...data, logs: logsNext });
    },
    [data, persist]
  );

  const mergeTodayLog = useCallback(
    (
      current: AppData,
      graveId: string,
      action: VisitAction,
      note: string,
      now: string,
      extra?: { memo?: string; snapshotBase64?: string }
    ): VisitLog[] => {
      const today = formatISODate(new Date());
      const existing = current.logs.find(
        (l) => l.graveId === graveId && l.date === today
      );
      if (existing) {
        return current.logs.map((l) =>
          l.id === existing.id
            ? {
                ...l,
                actions: Array.from(new Set([...l.actions, action])),
                note: !note
                  ? l.note
                  : l.note.includes(note)
                    ? l.note
                    : l.note
                      ? `${l.note}、${note}`
                      : note,
                memo: extra?.memo !== undefined ? extra.memo : l.memo,
                snapshotBase64:
                  extra?.snapshotBase64 ?? l.snapshotBase64,
              }
            : l
        );
      }
      return [
        ...current.logs,
        {
          id: uid("log"),
          graveId,
          date: today,
          actions: [action],
          note,
          memo: extra?.memo,
          snapshotBase64: extra?.snapshotBase64,
          createdAt: now,
        },
      ];
    },
    []
  );

  const saveVisitMemo = useCallback(
    (memo: string, snapshotBase64?: string) => {
      const current = getStoreSnapshot();
      const graveId =
        current.settings.activeGraveId ?? current.graves[0]?.id;
      if (!graveId) return { ok: false as const, error: "no-grave" };
      const now = new Date().toISOString();
      const trimmed = memo.trim();
      const result = persist({
        ...current,
        logs: mergeTodayLog(
          current,
          graveId,
          "memo",
          trimmed
            ? current.settings.locale === "ja"
              ? "一言を残しました"
              : "left a note"
            : "",
          now,
          {
            memo: trimmed || undefined,
            snapshotBase64,
          }
        ),
      });
      if (!result.ok) return { ok: false as const, error: result.error };
      return { ok: true as const };
    },
    [persist, mergeTodayLog]
  );

  const attachVisitSnapshot = useCallback(
    (snapshotBase64: string) => {
      if (!snapshotBase64) return;
      const current = getStoreSnapshot();
      const graveId =
        current.settings.activeGraveId ?? current.graves[0]?.id;
      if (!graveId) return;
      const now = new Date().toISOString();
      persist({
        ...current,
        logs: mergeTodayLog(current, graveId, "visit", "", now, {
          snapshotBase64,
        }),
      });
    },
    [persist, mergeTodayLog]
  );

  const cleanWeeds = useCallback(
    (note: string) => {
      if (!data || !activeGrave) return;
      const now = new Date().toISOString();
      persist({
        ...data,
        graves: data.graves.map((g) =>
          g.id === activeGrave.id
            ? { ...g, lastCleanedAt: now, debugExtraDays: 0, updatedAt: now }
            : g
        ),
        logs: mergeTodayLog(data, activeGrave.id, "clean", note, now),
      });
      track("weed_cleaned");
    },
    [data, activeGrave, persist, mergeTodayLog]
  );

  const polishStone = useCallback(
    (note: string) => {
      if (!data || !activeGrave) return;
      const now = new Date().toISOString();
      persist({
        ...data,
        graves: data.graves.map((g) =>
          g.id === activeGrave.id
            ? { ...g, lastPolishedAt: now, debugExtraDays: 0, updatedAt: now }
            : g
        ),
        logs: mergeTodayLog(data, activeGrave.id, "polish", note, now),
      });
      track("stone_polished");
    },
    [data, activeGrave, persist, mergeTodayLog]
  );

  const placeOffering = useCallback(
    (
      presetId: OfferingPresetId,
      memo: string | undefined,
      photoBase64: string | undefined,
      note: string,
      positions?: { x: number; y: number }[]
    ) => {
      if (!data || !activeGrave) return;
      const now = new Date().toISOString();
      const existing = data.offerings.filter((o) => o.graveId === activeGrave.id);
      // Place near the stone pedestal in the full-bleed grave photo
      const col = existing.length % 4;
      const row = Math.floor(existing.length / 4);
      const slots =
        positions && positions.length > 0
          ? positions
          : [
              {
                x: Math.min(72, Math.max(28, 38 + col * 8)),
                y: Math.min(68, Math.max(52, 58 + row * 4)),
              },
            ];
      const items: OfferingItem[] = slots.map((p) => ({
        id: uid("offering"),
        graveId: activeGrave.id,
        presetId,
        memo,
        photoBase64,
        placedAt: now,
        x: p.x,
        y: p.y,
      }));
      persist({
        ...data,
        offerings: [...data.offerings, ...items],
        logs: mergeTodayLog(data, activeGrave.id, "offer", note, now),
      });
      track("offering_placed", { preset: presetId });
    },
    [data, activeGrave, persist, mergeTodayLog]
  );

  const moveOffering = useCallback(
    (offeringId: string, x: number, y: number) => {
      if (!data) return;
      persist({
        ...data,
        offerings: data.offerings.map((o) =>
          o.id === offeringId ? { ...o, x, y } : o
        ),
      });
    },
    [data, persist]
  );

  const tidyOffering = useCallback(
    (offeringId: string, note: string) => {
      if (!data || !activeGrave) return;
      const now = new Date().toISOString();
      persist({
        ...data,
        offerings: data.offerings.filter((o) => o.id !== offeringId),
        logs: mergeTodayLog(data, activeGrave.id, "tidy", note, now),
      });
    },
    [data, activeGrave, persist, mergeTodayLog]
  );

  const addDebugDays = useCallback(
    (days: number) => {
      if (!data || !activeGrave) return;
      updateGrave(activeGrave.id, {
        debugExtraDays: (activeGrave.debugExtraDays ?? 0) + days,
      });
    },
    [data, activeGrave, updateGrave]
  );

  const resetDebugDays = useCallback(() => {
    if (!activeGrave) return;
    updateGrave(activeGrave.id, { debugExtraDays: 0 });
  }, [activeGrave, updateGrave]);

  const backup = useCallback(() => {
    if (!data) return;
    exportJson(data, `quiet-memorial-backup-${formatISODate(new Date())}.json`);
    track("backup_exported");
  }, [data]);

  const backupProfile = useCallback(() => {
    if (!activeGrave) return;
    exportProfileOnly(activeGrave);
    track("backup_exported", { profileOnly: true });
  }, [activeGrave]);

  const restore = useCallback(
    async (file: File) => {
      if (!data) return false;
      try {
        const parsed = await readJsonFile(file);
        if (isFullBackup(parsed)) {
          persist(parsed);
          return true;
        }
        // Profile-only import
        const p = parsed as {
          type?: string;
          profile?: Omit<GraveProfile, "id" | "createdAt" | "updatedAt">;
        };
        if (p.type === "profile-only" && p.profile) {
          const result = createGrave(p.profile);
          return result.ok;
        }
        return false;
      } catch {
        return false;
      }
    },
    [data, persist, createGrave]
  );

  const setSeasonTheme = useCallback(
    (seasonTheme: SeasonTheme) => updateSettings({ seasonTheme }),
    [updateSettings]
  );

  const clearAllData = useCallback(() => {
    const locale = getStoreSnapshot().settings.locale;
    persist({
      version: 1,
      settings: {
        ...DEFAULT_SETTINGS,
        locale,
        hasSeenOnboarding: false,
      },
      graves: [],
      offerings: [],
      logs: [],
    });
  }, [persist]);

  return {
    hydrated,
    data,
    settings,
    graves: data.graves,
    activeGrave,
    activeOfferings,
    activeLogs,
    updateSettings,
    setLocale,
    loadSample,
    createGrave,
    updateGrave,
    deleteGrave,
    setActiveGrave,
    cleanWeeds,
    polishStone,
    placeOffering,
    moveOffering,
    tidyOffering,
    saveVisitMemo,
    attachVisitSnapshot,
    addDebugDays,
    resetDebugDays,
    backup,
    backupProfile,
    restore,
    clearAllData,
    unlockPremium,
    setSeasonTheme,
    appendLog,
  };
}

export type AppStore = ReturnType<typeof useAppStore>;
