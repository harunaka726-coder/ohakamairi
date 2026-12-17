"use client";

import { useCallback, useRef, useState } from "react";
import { softHaptic } from "@/lib/haptic";

export function PolishOverlay({
  dust,
  hint,
  onPolished,
}: {
  dust: number; // 0–1
  hint: string;
  onPolished: () => void;
}) {
  const [progress, setProgress] = useState(0);
  const [shining, setShining] = useState(false);
  const done = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const hapticAt = useRef(0);

  // Dust fades gently as you stroke
  const opacity = Math.max(0, dust * (1 - progress) * 0.55);

  const finish = useCallback(() => {
    if (done.current) return;
    done.current = true;
    softHaptic(15);
    setShining(true);
    setTimeout(() => onPolished(), 400);
  }, [onPolished]);

  const advance = useCallback(
    (clientX: number, clientY: number) => {
      if (done.current || dust < 0.08) return;
      const prev = last.current;
      last.current = { x: clientX, y: clientY };
      if (!prev) return;
      const dist = Math.hypot(clientX - prev.x, clientY - prev.y);
      if (dist < 4) return;
      setProgress((p) => {
        const next = Math.min(1, p + dist / 1100);
        // Soft tick every ~25% of polish progress
        if (next - hapticAt.current >= 0.25) {
          hapticAt.current = next;
          softHaptic(8);
        }
        if (next >= 1) finish();
        return next;
      });
    },
    [dust, finish]
  );

  if (dust < 0.08 && progress === 0) return null;

  return (
    <div
      className={`absolute inset-[12%] z-10 cursor-crosshair touch-none rounded-sm ${
        shining ? "polish-shine" : ""
      }`}
      onPointerDown={(e) => {
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
        last.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerMove={(e) => {
        if (e.buttons === 0 && e.pointerType !== "touch") return;
        advance(e.clientX, e.clientY);
      }}
      onPointerUp={() => {
        last.current = null;
      }}
      onClick={() => {
        if (done.current || dust < 0.08) return;
        setProgress((p) => {
          const next = Math.min(1, p + 0.18);
          if (next >= 1) finish();
          return next;
        });
      }}
    >
      <div
        className="absolute inset-0 rounded-sm transition-opacity duration-500 ease-out"
        style={{
          background: `radial-gradient(ellipse at center, transparent 18%, var(--dust) 100%)`,
          opacity,
        }}
      />
      {opacity > 0.05 && (
        <p className="pointer-events-none absolute -bottom-6 left-0 right-0 text-center font-sans text-[11px] text-ink-faint">
          {hint}
        </p>
      )}
    </div>
  );
}
