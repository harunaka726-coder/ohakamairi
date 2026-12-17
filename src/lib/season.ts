import type { SeasonTheme } from "./types";

/** Auto season from current date (Northern Hemisphere / Japan). */
export function currentSeason(date: Date = new Date()): Exclude<SeasonTheme, "none"> {
  const month = date.getMonth() + 1; // 1–12
  if (month >= 3 && month <= 5) return "spring";
  if (month >= 6 && month <= 8) return "summer";
  if (month >= 9 && month <= 11) return "autumn";
  return "winter";
}

export function seasonClassName(date: Date = new Date()): string {
  return `season-${currentSeason(date)}`;
}
