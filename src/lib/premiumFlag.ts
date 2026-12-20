/** One-time purchase flag, kept apart from app data so backups/clears never grant or drop it. */
export const PREMIUM_FLAG_KEY = "pm_is_premium";

export function readPremiumFlag(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(PREMIUM_FLAG_KEY) === "true";
  } catch {
    return false;
  }
}

export function writePremiumFlag(): void {
  try {
    localStorage.setItem(PREMIUM_FLAG_KEY, "true");
  } catch {
    /* storage unavailable */
  }
}
