/** Stable tiny jitter from an id — hand-placed feel without jumping on re-render. */

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function offeringJitter(id: string): {
  x: number;
  y: number;
  rotate: number;
} {
  const h = hashString(id);
  const x = ((h % 9001) / 9001) * 10 - 5; // ±5px
  const y = (((h >>> 8) % 9001) / 9001) * 8 - 4; // ±4px
  const rotate = (((h >>> 16) % 9001) / 9001) * 5 - 2.5; // ±2.5deg
  return { x, y, rotate };
}

/** Default % placement for a new offering (slot index among existing). */
export function defaultOfferingPos(
  id: string,
  slotIndex: number
): { x: number; y: number } {
  const j = offeringJitter(id);
  const col = slotIndex % 5;
  const row = Math.floor(slotIndex / 5);
  return {
    x: Math.min(92, Math.max(8, 18 + col * 16 + j.x * 0.4)),
    y: Math.min(94, Math.max(55, 80 + row * 7 + j.y * 0.3)),
  };
}

export function clampOfferingPos(x: number, y: number): { x: number; y: number } {
  return {
    x: Math.min(94, Math.max(6, x)),
    y: Math.min(94, Math.max(40, y)),
  };
}
