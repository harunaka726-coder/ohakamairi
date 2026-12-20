import type { GraveStyle } from "./types";

export type Point = { x: number; y: number };
export type Rect = { x0: number; x1: number; y0: number; y1: number };

/**
 * Where things sit on a background photo. Coordinates are percent of the
 * image itself when `aspect` is set (converted through the image's placement),
 * or percent of the scene when `aspect` is null.
 */
export interface SceneLayout {
  src: string;
  /** Natural width / height of the image, or null for scene-space coords */
  aspect: number | null;
  /** Horizontal / vertical alignment of the image, percent */
  posX: number;
  posY: number;
  /**
   * Pulled-back framing: image height as a fraction of the scene, with its
   * bottom edge at `bottom` (fraction of scene height). Gaps show a blurred
   * copy. Omit for plain object-cover.
   */
  fit?: { height: number; bottom: number };
  /** Flower holders (left, right); y is the vase mouth */
  vases?: Point[];
  /** Height in px of a bouquet; other offerings scale from it */
  offeringSize: number;
  /** Offerings stand on this area (y is the surface they rest on) */
  offeringArea: Rect;
  weedZones: Rect[];
  portrait: Point;
  /** Where the cleaning bucket is set down (bottom-center) */
  tool: Point;
}

/** User-supplied photos: scene-space coordinates, plain cover. */
export const CUSTOM_LAYOUT: SceneLayout = {
  src: "",
  aspect: null,
  posX: 50,
  posY: 42,
  offeringSize: 44,
  offeringArea: { x0: 38, x1: 70, y0: 61, y1: 71 },
  weedZones: [{ x0: 18, x1: 82, y0: 72, y1: 88 }],
  portrait: { x: 22, y: 62 },
  tool: { x: 14, y: 86 },
};

export const JAPANESE_LAYOUT: SceneLayout = {
  src: "/japanesestylegrave.jpeg",
  aspect: 756 / 1344,
  posX: 50,
  posY: 55,
  vases: [
    { x: 29.9, y: 59.9 },
    { x: 70.1, y: 59.9 },
  ],
  offeringSize: 52,
  offeringArea: { x0: 38, x1: 62, y0: 63.8, y1: 64.8 },
  // Front gravel strip only; the side gravel is cropped away on phones
  weedZones: [{ x0: 14, x1: 86, y0: 79, y1: 82.4 }],
  portrait: { x: 50, y: 52 },
  tool: { x: 17, y: 82 },
};

export const WESTERN_LAYOUT: SceneLayout = {
  src: "/grave-western.jpeg",
  aspect: 756 / 1344,
  posX: 50,
  posY: 55,
  vases: [
    { x: 29.9, y: 59.9 },
    { x: 70.1, y: 59.9 },
  ],
  offeringSize: 52,
  offeringArea: { x0: 38, x1: 62, y0: 63.8, y1: 64.8 },
  // Front gravel strip only; the side gravel is cropped away on phones
  weedZones: [{ x0: 14, x1: 86, y0: 79, y1: 82.4 }],
  portrait: { x: 50, y: 46 },
  tool: { x: 17, y: 82 },
};

export const GARDEN_LAYOUT: SceneLayout = {
  src: "/bench.jpeg",
  aspect: 756 / 1344,
  posX: 50,
  posY: 55,
  // Offerings rest on the bench seat
  offeringSize: 48,
  offeringArea: { x0: 44, x1: 80, y0: 63.3, y1: 64 },
  // Dirt path in front of the bench
  weedZones: [{ x0: 14, x1: 86, y0: 74, y1: 83 }],
  portrait: { x: 31, y: 57.6 },
  tool: { x: 18, y: 80 },
};

export function layoutForStyle(style: GraveStyle): SceneLayout {
  if (style === "western") return WESTERN_LAYOUT;
  if (style === "garden") return GARDEN_LAYOUT;
  return JAPANESE_LAYOUT;
}

/** Pixel box of the background image inside a w×h scene. */
export function imageBox(
  layout: SceneLayout,
  width: number,
  height: number
): { left: number; top: number; width: number; height: number } | null {
  const aspect = layout.aspect;
  if (!aspect || width <= 0 || height <= 0) return null;
  let rw: number;
  let rh: number;
  let top: number;
  if (layout.fit) {
    rh = height * layout.fit.height;
    rw = rh * aspect;
    if (rw < width) {
      rw = width;
      rh = width / aspect;
    }
    top = height * layout.fit.bottom - rh;
  } else {
    if (width / height > aspect) {
      rw = width;
      rh = width / aspect;
    } else {
      rh = height;
      rw = height * aspect;
    }
    top = ((height - rh) * layout.posY) / 100;
  }
  const left = ((width - rw) * layout.posX) / 100;
  return { left, top, width: rw, height: rh };
}

/** Image-percent → scene-percent. */
export function makeScenePoint(
  layout: SceneLayout,
  width: number,
  height: number
): (p: Point) => Point {
  const box = imageBox(layout, width, height);
  if (!box) return (p) => p;
  return (p) => ({
    x: ((box.left + (p.x / 100) * box.width) / width) * 100,
    y: ((box.top + (p.y / 100) * box.height) / height) * 100,
  });
}
