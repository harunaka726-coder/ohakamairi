/** Core domain types for Quiet Memorial Garden */

export type Locale = "ja" | "en";

export type GraveStyle = "japanese" | "western" | "garden" | "frame" | "real";

export type MilestoneMode = "japanese" | "simple";

export type SeasonTheme = "none" | "spring" | "summer" | "autumn" | "winter";

export type OfferingPresetId =
  | "flowers"
  | "flowers2"
  | "sake"
  | "candle"
  | "coffee"
  | "tea"
  | "wine"
  | "beer"
  | "fruit"
  | "pet_treat"
  | "green_tea"
  | "water"
  | "wagashi"
  | "incense"
  | "custom";

export interface DateParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
}

/** Extra memorial days (e.g. wedding anniversary) — yearly unless year is set */
export interface CustomAnniversary {
  id: string;
  label: string;
  month: number;
  day: number;
  year?: number;
}

export interface GraveProfile {
  id: string;
  name: string;
  nickname?: string;
  /** 戒名（任意） */
  kaimyo?: string;
  relationship: string;
  deathDate: DateParts;
  birthDate?: DateParts;
  /** @deprecated prefer photosBase64; kept for older backups */
  photoBase64?: string;
  /** One or more portrait photos (premium: multiple, shown at random) */
  photosBase64?: string[];
  /** Actual gravesite photo for style "real" (premium) */
  sitePhotoBase64?: string;
  /** Extra anniversaries beyond 命日 */
  anniversaries?: CustomAnniversary[];
  style: GraveStyle;
  milestoneMode: MilestoneMode;
  createdAt: string; // ISO
  updatedAt: string;
  lastCleanedAt?: string;
  lastPolishedAt?: string;
  debugExtraDays?: number;
  /** Portrait placement on the garden scene (percent) */
  portraitX?: number;
  portraitY?: number;
  /** Portrait size multiplier (1 = default) */
  portraitScale?: number;
}

/** Free: single photo. Premium: many. */
export const FREE_PHOTO_LIMIT = 1;
export const PREMIUM_PHOTO_LIMIT = 24;

export interface OfferingItem {
  id: string;
  graveId: string;
  presetId: OfferingPresetId;
  memo?: string;
  photoBase64?: string;
  placedAt: string; // ISO
  /** Horizontal position as % of scene width (0–100) */
  x?: number;
  /** Vertical position as % of scene height (0–100) */
  y?: number;
}

export type VisitAction = "clean" | "polish" | "offer" | "visit" | "tidy" | "memo";

export interface VisitLog {
  id: string;
  graveId: string;
  date: string; // YYYY-MM-DD
  actions: VisitAction[];
  note: string;
  /** Optional message to the deceased */
  memo?: string;
  /** Snapshot of the garden that day */
  snapshotBase64?: string;
  createdAt: string;
}

export interface AppSettings {
  locale: Locale;
  activeGraveId: string | null;
  notificationsEnabled: boolean;
  premiumUnlocked: boolean;
  seasonTheme: SeasonTheme;
  hasSeenOnboarding: boolean;
}

export interface AppData {
  version: 1;
  settings: AppSettings;
  graves: GraveProfile[];
  offerings: OfferingItem[];
  logs: VisitLog[];
}

export const FREE_GRAVE_LIMIT = 1;

export const OFFERING_FADE_DAYS = 5;

export const DEFAULT_SETTINGS: AppSettings = {
  locale: "ja",
  activeGraveId: null,
  notificationsEnabled: false,
  premiumUnlocked: false,
  seasonTheme: "none",
  hasSeenOnboarding: false,
};
