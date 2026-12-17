/** Subtle tactile feedback when supported (iOS Safari / Android Chrome). */
export function softHaptic(ms = 15): void {
  if (typeof navigator === "undefined") return;
  try {
    navigator.vibrate?.(ms);
  } catch {
    // ignore unsupported / denied
  }
}
