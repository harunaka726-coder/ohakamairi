"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { softHaptic } from "@/lib/haptic";
import type { Point, Rect } from "@/lib/sceneLayout";

export type DebrisKind = "weed" | "leaf";

export interface DebrisItem {
  id: string;
  x: number;
  y: number;
  width: number;
  flip: boolean;
  tilt: number;
  sweepDir: 1 | -1;
  removing?: boolean;
}

const DEBRIS_SRC: Record<DebrisKind, string> = {
  weed: "/cleaning/glass.png",
  leaf: "/cleaning/leaves.png",
};

/** Spring–summer grows weeds; autumn–winter drops leaves. */
export function seasonalDebrisKind(date: Date = new Date()): DebrisKind {
  const m = date.getMonth() + 1;
  return m >= 3 && m <= 8 ? "weed" : "leaf";
}

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeDebris(count: number, seed: number, zones: Rect[]): DebrisItem[] {
  const rand = seeded(seed || 1);
  const areas = zones.map((z) => (z.x1 - z.x0) * (z.y1 - z.y0));
  const total = areas.reduce((a, b) => a + b, 0) || 1;
  const pickZone = () => {
    let r = rand() * total;
    for (let i = 0; i < zones.length; i++) {
      r -= areas[i];
      if (r <= 0) return zones[i];
    }
    return zones[zones.length - 1];
  };
  const items: DebrisItem[] = [];
  for (let i = 0; i < count; i++) {
    const z = pickZone();
    const x = z.x0 + rand() * (z.x1 - z.x0);
    items.push({
      id: `d_${i}_${seed}`,
      x,
      y: z.y0 + rand() * (z.y1 - z.y0),
      width: 40 + rand() * 26,
      flip: rand() > 0.5,
      tilt: rand() * 10 - 5,
      sweepDir: x < (z.x0 + z.x1) / 2 ? -1 : 1,
    });
  }
  return items;
}

const REMOVE_MS = { weed: 800, leaf: 650 } as const;

function WeedLayerInner({
  count,
  seed,
  kind,
  hint,
  zones,
  toScene,
  sweepKey,
  onAllCleared,
}: {
  count: number;
  seed: number;
  kind: DebrisKind;
  hint: string;
  zones: Rect[];
  toScene: (p: Point) => Point;
  sweepKey: number;
  onAllCleared: () => void;
}) {
  const [items, setItems] = useState(() =>
    makeDebris(count, seed + count, zones)
  );
  const clearedRef = useRef(false);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const removeOne = useCallback(
    (id: string, haptic = true) => {
      if (haptic) softHaptic(15);
      setItems((prev) => {
        if (prev.find((it) => it.id === id)?.removing) return prev;
        setTimeout(() => {
          setItems((curr) => {
            const filtered = curr.filter((it) => it.id !== id);
            if (filtered.length === 0 && !clearedRef.current) {
              clearedRef.current = true;
              onAllCleared();
            }
            return filtered;
          });
        }, REMOVE_MS[kind]);
        return prev.map((it) =>
          it.id === id ? { ...it, removing: true } : it
        );
      });
    },
    [onAllCleared, kind]
  );

  // Cleaning tool sweeps everything, one patch at a time
  const mountSweepKey = useRef(sweepKey);
  useEffect(() => {
    if (sweepKey === mountSweepKey.current) return;
    const pending = itemsRef.current.filter((it) => !it.removing);
    const timers = pending.map((it, i) =>
      setTimeout(() => removeOne(it.id, i === 0), 260 + i * 240)
    );
    return () => timers.forEach(clearTimeout);
  }, [sweepKey, removeOne]);

  if (items.length === 0) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      {hint && (
        <p className="pointer-events-none absolute bottom-3 left-0 right-0 text-center font-sans text-[11px] text-ink-faint">
          {hint}
        </p>
      )}
      {items.map((it) => {
        const raw = toScene(it);
        const p = { x: Math.min(95, Math.max(5, raw.x)), y: raw.y };
        const anim = it.removing
          ? kind === "weed"
            ? "animate-weed-float"
            : "animate-leaf-sweep"
          : "";
        return (
          <button
            key={it.id}
            type="button"
            aria-label={kind}
            className="pointer-events-auto absolute flex min-h-[44px] min-w-[44px] touch-manipulation items-end justify-center"
            style={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              transform: "translate(-50%, -100%)",
            }}
            onClick={(e) => {
              e.stopPropagation();
              if (!it.removing) removeOne(it.id);
            }}
          >
            <span
              className={`block ${anim}`}
              style={{ "--sweep-dir": it.sweepDir } as React.CSSProperties}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={DEBRIS_SRC[kind]}
                alt=""
                draggable={false}
                className="block h-auto max-w-none"
                style={{
                  width: it.width,
                  transform: `rotate(${it.tilt}deg) scaleX(${it.flip ? -1 : 1})`,
                }}
              />
            </span>
          </button>
        );
      })}
    </div>
  );
}

const DEFAULT_ZONES: Rect[] = [{ x0: 18, x1: 82, y0: 72, y1: 88 }];
const identity = (p: Point) => p;

export function WeedLayer({
  decay,
  seed,
  hint,
  kind = "weed",
  zones = DEFAULT_ZONES,
  toScene = identity,
  sweepKey = 0,
  maxCount = 7,
  onAllCleared,
}: {
  decay: number;
  seed: number;
  hint: string;
  kind?: DebrisKind;
  zones?: Rect[];
  toScene?: (p: Point) => Point;
  /** Bump to sweep all debris away */
  sweepKey?: number;
  maxCount?: number;
  onAllCleared: () => void;
}) {
  const count = Math.round(decay * maxCount);
  if (count <= 0) return null;
  return (
    <WeedLayerInner
      key={`${seed}-${count}-${kind}`}
      count={count}
      seed={seed}
      kind={kind}
      hint={hint}
      zones={zones}
      toScene={toScene}
      sweepKey={sweepKey}
      onAllCleared={onAllCleared}
    />
  );
}
