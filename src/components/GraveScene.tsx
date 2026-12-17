"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { toPng } from "html-to-image";
import { careDecay } from "@/lib/memorial";
import {
  clampOfferingPos,
  defaultOfferingPos,
  offeringJitter,
} from "@/lib/placement";
import {
  getDisplayPhotos,
  nextPhotoIndex,
  pickRandomIndex,
} from "@/lib/photos";
import type { GraveProfile, OfferingItem, Locale } from "@/lib/types";
import { OFFERING_FADE_DAYS } from "@/lib/types";
import { daysBetween } from "@/lib/dates";
import { WeedLayer } from "./WeedLayer";
import { PolishOverlay } from "./PolishOverlay";
import { GraveVisual } from "./GraveVisual";
import { t } from "@/i18n";

const OFFERING_EMOJI: Record<string, string> = {
  flowers: "🌸",
  candle: "🕯️",
  coffee: "☕",
  tea: "🫖",
  wine: "🍷",
  beer: "🍺",
  fruit: "🍊",
  pet_treat: "🦴",
  green_tea: "🍵",
  water: "💧",
  wagashi: "🍡",
  incense: "🪔",
  custom: "🖼️",
};

export type GraveSceneHandle = {
  captureSnapshot: () => Promise<string | null>;
  playAirClear: () => void;
};

export const GraveScene = forwardRef<
  GraveSceneHandle,
  {
    grave: GraveProfile;
    offerings: OfferingItem[];
    locale: Locale;
    onCleaned: () => void;
    onPolished: () => void;
    onTidy: (id: string) => void;
    onMoveOffering: (id: string, x: number, y: number) => void;
  }
>(function GraveScene(
  { grave, offerings, locale, onCleaned, onPolished, onTidy, onMoveOffering },
  ref
) {
  const dict = t(locale);
  const rootRef = useRef<HTMLDivElement>(null);
  const debug = grave.debugExtraDays ?? 0;
  const isReal = grave.style === "real";
  const weedDecay = careDecay(grave.lastCleanedAt, new Date(), debug, 14);
  const dustDecay = careDecay(grave.lastPolishedAt, new Date(), debug, 14);
  const seed = useMemo(
    () => grave.id.split("").reduce((a, c) => a + c.charCodeAt(0), 0),
    [grave.id]
  );

  const photos = useMemo(() => getDisplayPhotos(grave), [grave]);
  const [photoIdx, setPhotoIdx] = useState(() => pickRandomIndex(photos.length));
  const [photoFading, setPhotoFading] = useState(false);
  const fadeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const displayPhoto =
    photos.length > 0 ? photos[Math.min(photoIdx, photos.length - 1)] : undefined;
  const canCyclePhoto = photos.length > 1;

  const cyclePhoto = useCallback(() => {
    if (photos.length < 2 || photoFading) return;
    setPhotoFading(true);
    if (fadeTimer.current) clearTimeout(fadeTimer.current);
    fadeTimer.current = setTimeout(() => {
      setPhotoIdx((i) => nextPhotoIndex(i, photos.length));
      setPhotoFading(false);
    }, 220);
  }, [photos.length, photoFading]);

  // Keep index in range if photo list shrinks
  useEffect(() => {
    if (photos.length === 0) return;
    setPhotoIdx((i) => (i >= photos.length ? pickRandomIndex(photos.length) : i));
  }, [photos.length]);

  const [rippleId, setRippleId] = useState<string | null>(null);
  const seenOfferings = useRef<Set<string>>(new Set(offerings.map((o) => o.id)));

  useEffect(() => {
    const prev = seenOfferings.current;
    const newest = offerings.find((o) => !prev.has(o.id));
    seenOfferings.current = new Set(offerings.map((o) => o.id));
    if (!newest) return;
    setRippleId(newest.id);
    const t = setTimeout(() => setRippleId(null), 950);
    return () => clearTimeout(t);
  }, [offerings]);

  const [airClear, setAirClear] = useState(false);
  const [lingerText, setLingerText] = useState<string | null>(null);
  const airTimers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const playAirClear = useCallback(() => {
    airTimers.current.forEach(clearTimeout);
    airTimers.current = [];
    setAirClear(true);
    setLingerText(dict.cleanedFeedback);
    airTimers.current.push(
      setTimeout(() => setAirClear(false), 1400),
      setTimeout(() => setLingerText(null), 2200)
    );
  }, [dict.cleanedFeedback]);

  useImperativeHandle(ref, () => ({
    captureSnapshot: async () => {
      if (!rootRef.current) return null;
      try {
        return await toPng(rootRef.current, {
          cacheBust: true,
          pixelRatio: 1.5,
          backgroundColor: "#f0ede6",
        });
      } catch {
        return grave.sitePhotoBase64 || displayPhoto || null;
      }
    },
    playAirClear,
  }));

  useEffect(() => {
    return () => {
      if (fadeTimer.current) clearTimeout(fadeTimer.current);
      airTimers.current.forEach(clearTimeout);
    };
  }, []);

  return (
    <div
      ref={rootRef}
      className={
        isReal
          ? "relative mx-auto min-h-[70dvh] w-full max-w-lg overflow-hidden rounded-md border border-line bg-[#1a1814]"
          : "relative mx-auto aspect-[3/4] w-full max-w-md overflow-hidden rounded-md border border-line bg-gradient-to-b from-[#ebe4d8] via-[#e7dfd2] to-[#d5cbb8] sm:max-w-lg"
      }
    >
      {!isReal && (
        <div className="absolute inset-x-0 bottom-0 h-[42%] bg-gradient-to-t from-[#c9b89a]/70 to-transparent" />
      )}

      <div
        className={
          isReal
            ? "absolute inset-0"
            : "absolute inset-0 flex flex-col items-center justify-center pt-4"
        }
      >
        <GraveVisual
          grave={grave}
          photo={displayPhoto}
          kaimyo={grave.kaimyo}
          fullBleed={isReal}
          photoFading={photoFading}
          onPhotoTap={cyclePhoto}
          canCyclePhoto={canCyclePhoto}
        />
      </div>

      <PolishOverlay
        dust={dustDecay}
        hint={dict.polishHint}
        onPolished={onPolished}
      />

      <div className="absolute inset-0 z-30">
        {offerings.map((o, index) => (
          <DraggableOffering
            key={o.id}
            offering={o}
            index={index}
            debug={debug}
            isReal={isReal}
            showRipple={rippleId === o.id}
            fadedHint={dict.fadedHint}
            tidyLabel={dict.tidyOffering}
            tidyHint={dict.tidyHint}
            sceneRef={rootRef}
            onTidy={onTidy}
            onMove={onMoveOffering}
          />
        ))}
      </div>

      <WeedLayer
        decay={weedDecay}
        seed={seed}
        hint={dict.weedsHint}
        onAllCleared={() => {
          playAirClear();
          onCleaned();
        }}
      />

      {airClear && (
        <div
          aria-hidden
          className="animate-air-clear pointer-events-none absolute inset-0 z-40 bg-[radial-gradient(ellipse_at_center,rgba(250,248,245,0.55)_0%,transparent_70%)]"
        />
      )}

      {lingerText && (
        <p
          className={`animate-linger-text pointer-events-none absolute inset-x-0 top-[42%] z-50 text-center font-serif text-base tracking-wider ${
            isReal ? "text-paper/90" : "text-ink/75"
          }`}
        >
          {lingerText}
        </p>
      )}
    </div>
  );
});

function DraggableOffering({
  offering: o,
  index,
  debug,
  isReal,
  showRipple,
  fadedHint,
  tidyLabel,
  tidyHint,
  sceneRef,
  onTidy,
  onMove,
}: {
  offering: OfferingItem;
  index: number;
  debug: number;
  isReal: boolean;
  showRipple: boolean;
  fadedHint: string;
  tidyLabel: string;
  tidyHint: string;
  sceneRef: React.RefObject<HTMLDivElement | null>;
  onTidy: (id: string) => void;
  onMove: (id: string, x: number, y: number) => void;
}) {
  const age = daysBetween(new Date(o.placedAt), new Date()) + debug;
  const faded = age >= OFFERING_FADE_DAYS;
  const jitter = offeringJitter(o.id);
  const fallback = useMemo(
    () => defaultOfferingPos(o.id, index),
    [o.id, index]
  );
  const [pos, setPos] = useState({
    x: o.x ?? fallback.x,
    y: o.y ?? fallback.y,
  });
  const [lifting, setLifting] = useState(false);
  const drag = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);

  useEffect(() => {
    setPos({
      x: o.x ?? fallback.x,
      y: o.y ?? fallback.y,
    });
  }, [o.x, o.y, fallback.x, fallback.y]);

  const toPercent = (clientX: number, clientY: number) => {
    const el = sceneRef.current;
    if (!el) return pos;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return pos;
    return clampOfferingPos(
      ((clientX - rect.left) / rect.width) * 100,
      ((clientY - rect.top) / rect.height) * 100
    );
  };

  return (
    <button
      type="button"
      className="absolute touch-none select-none"
      style={{
        left: `${pos.x}%`,
        top: `${pos.y}%`,
        opacity: faded ? 0.45 : 1,
        transform: `translate(-50%, -50%) rotate(${jitter.rotate}deg)`,
        zIndex: lifting ? 45 : 30,
      }}
      title={faded ? fadedHint : `${o.memo || tidyLabel} — ${tidyHint}`}
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        setLifting(true);
        drag.current = {
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          moved: false,
        };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.pointerId !== e.pointerId) return;
        const dist = Math.hypot(e.clientX - d.startX, e.clientY - d.startY);
        if (dist > 8) d.moved = true;
        if (!d.moved) return;
        setPos(toPercent(e.clientX, e.clientY));
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        if (!d || d.pointerId !== e.pointerId) return;
        try {
          (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
        drag.current = null;
        setLifting(false);
        if (d.moved) {
          const next = toPercent(e.clientX, e.clientY);
          setPos(next);
          onMove(o.id, next.x, next.y);
        } else {
          onTidy(o.id);
        }
      }}
      onPointerCancel={() => {
        drag.current = null;
        setLifting(false);
        setPos({ x: o.x ?? fallback.x, y: o.y ?? fallback.y });
      }}
    >
      <span className="animate-offering-settle relative flex max-w-[6.5rem] flex-col items-center gap-1">
        {showRipple && (
          <span
            aria-hidden
            className="animate-offering-ripple pointer-events-none absolute left-1/2 top-[28%] z-0 h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full border border-accent-soft/50"
          />
        )}
        {o.presetId === "custom" && o.photoBase64 ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={o.photoBase64}
            alt=""
            className="relative z-[1] h-16 w-16 rounded-md border border-line object-cover"
            draggable={false}
          />
        ) : (
          <span className="relative z-[1] text-3xl">
            {OFFERING_EMOJI[o.presetId] ?? "✦"}
          </span>
        )}
        {o.memo && (
          <span
            className={`relative z-[1] line-clamp-2 text-center font-sans text-xs leading-tight ${
              isReal ? "text-paper/90" : "text-ink-muted"
            }`}
          >
            {o.memo}
          </span>
        )}
      </span>
    </button>
  );
}
