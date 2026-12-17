import { uid } from "./storage";
import type { AppData, GraveProfile, OfferingItem, VisitLog } from "./types";

/** One-tap sample space for first launch. */
export function createSampleGrave(locale: "ja" | "en"): {
  grave: GraveProfile;
  offerings: OfferingItem[];
  logs: VisitLog[];
} {
  const now = new Date();
  const iso = now.toISOString();
  const id = uid("grave");

  const grave: GraveProfile = {
    id,
    name: locale === "ja" ? "サンプル太郎" : "Sample Memorial",
    nickname: locale === "ja" ? "おじいちゃん" : "Grandpa",
    relationship: locale === "ja" ? "祖父" : "Grandfather",
    deathDate: {
      year: now.getFullYear() - 3,
      month: 3,
      day: 15,
    },
    birthDate: {
      year: now.getFullYear() - 85,
      month: 6,
      day: 10,
    },
    style: "japanese",
    milestoneMode: "japanese",
    createdAt: iso,
    updatedAt: iso,
    lastCleanedAt: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    lastPolishedAt: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    debugExtraDays: 0,
  };

  const offerings: OfferingItem[] = [
    {
      id: uid("offering"),
      graveId: id,
      presetId: "flowers",
      memo: locale === "ja" ? "好きだった白い花" : "Favorite white flowers",
      placedAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    },
  ];

  const visitDate = new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000);
  const y = visitDate.getFullYear();
  const m = String(visitDate.getMonth() + 1).padStart(2, "0");
  const d = String(visitDate.getDate()).padStart(2, "0");

  const logs: VisitLog[] = [
    {
      id: uid("log"),
      graveId: id,
      date: `${y}-${m}-${d}`,
      actions: ["clean", "polish", "offer"],
      note:
        locale === "ja"
          ? "草を取り、花をお供えしました"
          : "Cleared weeds and placed flowers",
      createdAt: visitDate.toISOString(),
    },
  ];

  return { grave, offerings, logs };
}

export function applySampleToData(data: AppData, locale: "ja" | "en"): AppData {
  const sample = createSampleGrave(locale);
  return {
    ...data,
    settings: {
      ...data.settings,
      activeGraveId: sample.grave.id,
      hasSeenOnboarding: true,
      locale,
    },
    graves: [...data.graves, sample.grave],
    offerings: [...data.offerings, ...sample.offerings],
    logs: [...data.logs, ...sample.logs],
  };
}
