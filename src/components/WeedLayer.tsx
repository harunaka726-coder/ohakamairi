"use client";

import { useCallback, useRef, useState } from "react";
import { softHaptic } from "@/lib/haptic";

export interface DebrisItem {
  id: string;
  x: number;
  y: number;
  kind: "weed" | "leaf";
  rotate: number;
  size: number;
  removing?: boolean;
}

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeDebris(count: number, seed: number): DebrisItem[] {
  const rand = seeded(seed || 1);
  const items: DebrisItem[] = [];
  for (let i = 0; i < count; i++) {
    items.push({
      id: `d_${i}_${seed}`,
      x: 8 + rand() * 84,
      y: 55 + rand() * 38,
      kind: rand() > 0.45 ? "leaf" : "weed",
      rotate: rand() * 360,
      size: 14 + rand() * 18,
    });
  }
  return items;
}

function WeedLayerInner({
  count,
  seed,
  hint,
  onAllCleared,
}: {
  count: number;
  seed: number;
  hint: string;
  onAllCleared: () => void;
}) {
  const [items, setItems] = useState(() => makeDebris(count, seed + count));
  const clearedRef = useRef(false);

  const removeOne = useCallback(
    (id: string) => {
      softHaptic(15);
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
        }, 500);
        return prev.map((it) =>
          it.id === id ? { ...it, removing: true } : it
        );
      });
    },
    [onAllCleared]
  );

  if (items.length === 0) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      <p className="pointer-events-none absolute bottom-3 left-0 right-0 text-center font-sans text-[11px] text-ink-faint">
        {hint}
      </p>
      {items.map((it) => (
        <button
          key={it.id}
          type="button"
          aria-label={it.kind}
          className={`pointer-events-auto absolute touch-manipulation ${
            it.removing ? "animate-weed-pull" : ""
          }`}
          style={
            {
              left: `${it.x}%`,
              top: `${it.y}%`,
              width: Math.max(it.size, 44),
              height: Math.max(it.size, 44),
              "--weed-rot": `${it.rotate}deg`,
              transform: it.removing
                ? undefined
                : `translate(-50%, -50%) rotate(${it.rotate}deg)`,
            } as React.CSSProperties
          }
          onClick={(e) => {
            e.stopPropagation();
            if (!it.removing) removeOne(it.id);
          }}
        >
          <span
            className="absolute left-1/2 top-1/2 block"
            style={{
              width: it.size,
              height: it.size,
              transform: "translate(-50%, -50%)",
            }}
          >
            {it.kind === "weed" ? <WeedSvg /> : <LeafSvg />}
          </span>
        </button>
      ))}
    </div>
  );
}

export function WeedLayer({
  decay,
  seed,
  hint,
  onAllCleared,
}: {
  decay: number;
  seed: number;
  hint: string;
  onAllCleared: () => void;
}) {
  const count = Math.round(decay * 12);
  if (count <= 0) return null;
  return (
    <WeedLayerInner
      key={`${seed}-${count}`}
      count={count}
      seed={seed}
      hint={hint}
      onAllCleared={onAllCleared}
    />
  );
}

function WeedSvg() {
  return (
    <svg viewBox="0 0 24 24" className="h-full w-full text-moss">
      <path
        fill="currentColor"
        d="M12 22c0-6 2.5-10 4-13-2 1-3.5 3-4 5-.5-2-2-4-4-5 1.5 3 4 7 4 13z"
        opacity="0.85"
      />
      <path
        fill="currentColor"
        d="M11 10c-1-3-3-5-5-6 2 2 3.5 4.5 4 7 .2-1.5 1-3 2.5-4.5C11.5 8 11.2 9 11 10z"
        opacity="0.7"
      />
    </svg>
  );
}

function LeafSvg() {
  return (
    <svg viewBox="0 0 24 24" className="h-full w-full text-leaf">
      <path
        fill="currentColor"
        d="M12 3c6 2 9 7 8 12-4 1-9-1-12-5S6 4 12 3z"
        opacity="0.9"
      />
      <path
        stroke="#6b5340"
        strokeWidth="0.8"
        fill="none"
        d="M12 5c0 5-1 9-3 12"
        opacity="0.5"
      />
    </svg>
  );
}
