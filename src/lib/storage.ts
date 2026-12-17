import {
  type AppData,
  type AppSettings,
  type GraveProfile,
  type OfferingItem,
  type VisitLog,
  DEFAULT_SETTINGS,
} from "./types";

const STORAGE_KEY = "quiet-memorial-garden:v1";

function emptyData(): AppData {
  return {
    version: 1,
    settings: { ...DEFAULT_SETTINGS },
    graves: [],
    offerings: [],
    logs: [],
  };
}

export function loadAppData(): AppData {
  if (typeof window === "undefined") return emptyData();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyData();
    const parsed = JSON.parse(raw) as AppData;
    if (parsed.version !== 1) return emptyData();
    return {
      version: 1,
      settings: {
        ...DEFAULT_SETTINGS,
        ...parsed.settings,
        // MVP: all features unlocked (multi-space, multi-photo, etc.)
        premiumUnlocked: true,
      },
      graves: parsed.graves ?? [],
      offerings: parsed.offerings ?? [],
      logs: parsed.logs ?? [],
    };
  } catch {
    return emptyData();
  }
}

export function saveAppData(data: AppData): { ok: true } | { ok: false; error: string } {
  if (typeof window === "undefined") return { ok: true };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return { ok: true };
  } catch (e) {
    const message = e instanceof Error ? e.message : "save failed";
    const quota =
      e instanceof DOMException &&
      (e.name === "QuotaExceededError" || e.code === 22);
    return {
      ok: false,
      error: quota ? "quota" : message,
    };
  }
}

export function uid(prefix = "id"): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function exportJson(data: AppData, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  downloadBlob(blob, filename);
}

export function exportProfileOnly(grave: GraveProfile): void {
  const payload = {
    version: 1 as const,
    type: "profile-only" as const,
    profile: {
      name: grave.name,
      nickname: grave.nickname,
      kaimyo: grave.kaimyo,
      relationship: grave.relationship,
      deathDate: grave.deathDate,
      birthDate: grave.birthDate,
      photoBase64: grave.photoBase64,
      photosBase64: grave.photosBase64,
      sitePhotoBase64: grave.sitePhotoBase64,
      anniversaries: grave.anniversaries,
      style: grave.style,
      milestoneMode: grave.milestoneMode,
    },
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
  downloadBlob(blob, `memorial-profile-${grave.name || "export"}.json`);
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function readJsonFile(file: File): Promise<unknown> {
  const text = await file.text();
  return JSON.parse(text);
}

export function isFullBackup(data: unknown): data is AppData {
  return (
    typeof data === "object" &&
    data !== null &&
    (data as AppData).version === 1 &&
    Array.isArray((data as AppData).graves)
  );
}

export type { AppData, AppSettings, GraveProfile, OfferingItem, VisitLog };
