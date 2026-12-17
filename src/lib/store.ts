import { type AppData, DEFAULT_SETTINGS } from "./types";
import { loadAppData, saveAppData } from "./storage";

function emptyData(): AppData {
  return {
    version: 1,
    settings: { ...DEFAULT_SETTINGS },
    graves: [],
    offerings: [],
    logs: [],
  };
}

const serverSnapshot = emptyData();
let memory: AppData = emptyData();
let hydrated = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function ensureHydrated() {
  if (hydrated || typeof window === "undefined") return;
  memory = loadAppData();
  hydrated = true;
}

export function subscribeStore(listener: () => void): () => void {
  ensureHydrated();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getStoreSnapshot(): AppData {
  return memory;
}

export function getServerStoreSnapshot(): AppData {
  return serverSnapshot;
}

export function isStoreHydrated(): boolean {
  return hydrated;
}

export function getServerHydrated(): boolean {
  return false;
}

export function setStoreData(
  next: AppData
): { ok: true } | { ok: false; error: string } {
  const result = saveAppData(next);
  if (!result.ok) return result;
  memory = next;
  hydrated = true;
  emit();
  return { ok: true };
}
