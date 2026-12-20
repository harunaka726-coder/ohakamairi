"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import {
  CalendarDays,
  Check,
  CircleHelp,
  Flower2,
  Leaf,
  Menu,
  Settings,
  Share2,
} from "lucide-react";
import { toPng } from "html-to-image";
import { fill, t } from "@/i18n";
import { formatDateEn, formatDateJaPlain } from "@/lib/dates";
import { softHaptic } from "@/lib/haptic";
import { careDecay, computeMemorialInfo } from "@/lib/memorial";
import {
  clampOfferingPos,
  defaultOfferingPos,
  offeringJitter,
} from "@/lib/placement";
import {
  getDisplayPhotos,
  getGravePhotos,
  nextPhotoIndex,
  pickRandomIndex,
  pickRandomPhoto,
} from "@/lib/photos";
import type { GraveProfile, Locale, OfferingItem } from "@/lib/types";
import { OFFERING_FADE_DAYS } from "@/lib/types";
import { daysBetween } from "@/lib/dates";
import { seasonalDebrisKind, WeedLayer } from "./WeedLayer";
import { PolishOverlay } from "./PolishOverlay";
import {
  CUSTOM_LAYOUT,
  imageBox,
  layoutForStyle,
  makeScenePoint,
  type Point,
} from "@/lib/sceneLayout";
import { FLOWER_PRESETS, OfferingIcon } from "./OfferingIcon";

export type MemorialGardenHandle = {
  captureSnapshot: () => Promise<string | null>;
  playAirClear: () => void;
  /** Scene-percent positions for a new offering (two for flowers on vases) */
  offeringSlots: (presetId: string) => Point[];
};

export const MemorialGarden = forwardRef<
  MemorialGardenHandle,
  {
    grave: GraveProfile;
    offerings: OfferingItem[];
    locale: Locale;
    onCleaned: () => void;
    onPolished: () => void;
    onTidy: (id: string) => void;
    onMoveOffering: (id: string, x: number, y: number) => void;
    onOffer: () => void;
    onOpenLog: () => void;
    onOpenSettings: () => void;
    onPortraitChange: (x: number, y: number, scale: number) => void;
    graves: GraveProfile[];
    onSelectGrave: (id: string) => void;
    onShare: () => void;
  }
>(function MemorialGarden(
  {
    grave,
    offerings,
    locale,
    onCleaned,
    onPolished,
    onTidy,
    onMoveOffering,
    onOffer,
    onOpenLog,
    onOpenSettings,
    onPortraitChange,
    graves,
    onSelectGrave,
    onShare,
  },
  ref
) {
  const dict = t(locale);
  const [menuOpen, setMenuOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const debug = grave.debugExtraDays ?? 0;
  const weedDecay = careDecay(grave.lastCleanedAt, new Date(), debug, 3);
  const debrisKind = useMemo(() => seasonalDebrisKind(), []);
  const dustDecay = careDecay(grave.lastPolishedAt, new Date(), debug, 14);
  const seed = useMemo(
    () => grave.id.split("").reduce((a, c) => a + c.charCodeAt(0), 0),
    [grave.id]
  );

  const customBase =
    grave.sitePhotoBase64 ||
    (grave.style === "real" ? pickRandomPhoto(getGravePhotos(grave)) : undefined);
  const layout = customBase ? CUSTOM_LAYOUT : layoutForStyle(grave.style);
  const isFrame = grave.style === "frame";
  const basePhoto = customBase || layout.src;

  const [sceneSize, setSceneSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const update = () => setSceneSize({ w: el.clientWidth, h: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const toScene = useMemo(
    () => makeScenePoint(layout, sceneSize.w, sceneSize.h),
    [layout, sceneSize.w, sceneSize.h]
  );
  const box = useMemo(
    () => imageBox(layout, sceneSize.w, sceneSize.h),
    [layout, sceneSize.w, sceneSize.h]
  );
  const toSceneRef = useRef(toScene);
  toSceneRef.current = toScene;

  const portraits = useMemo(() => getGravePhotos(grave), [grave]);
  const displayPhotos = useMemo(() => getDisplayPhotos(grave), [grave]);
  const [photoIdx, setPhotoIdx] = useState(() =>
    pickRandomIndex(Math.max(portraits.length, 1))
  );
  const [photoFading, setPhotoFading] = useState(false);
  const fadeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const portrait =
    portraits.length > 0
      ? portraits[Math.min(photoIdx, portraits.length - 1)]
      : undefined;

  const cyclePortrait = useCallback(() => {
    if (portraits.length < 2 || photoFading) return;
    setPhotoFading(true);
    if (fadeTimer.current) clearTimeout(fadeTimer.current);
    fadeTimer.current = setTimeout(() => {
      setPhotoIdx((i) => nextPhotoIndex(i, portraits.length));
      setPhotoFading(false);
    }, 220);
  }, [portraits.length, photoFading]);

  const info = computeMemorialInfo(
    grave.deathDate,
    grave.birthDate,
    grave.milestoneMode,
    locale
  );
  const deathLabel =
    locale === "ja"
      ? formatDateJaPlain(grave.deathDate)
      : formatDateEn(grave.deathDate);
  const displayName = grave.nickname || grave.name;
  const titleLine = `${grave.relationship} ${displayName}`.trim();

  const milestoneLine = info.nextMilestone
    ? fill(dict.untilMilestone, {
        label: info.nextMilestone.label,
        days: info.nextMilestone.daysLeft,
      })
    : fill(dict.yearsMonths, { years: info.years, months: info.months });

  const [rippleId, setRippleId] = useState<string | null>(null);
  const seenOfferings = useRef<Set<string>>(new Set(offerings.map((o) => o.id)));

  useEffect(() => {
    const prev = seenOfferings.current;
    const newest = offerings.find((o) => !prev.has(o.id));
    seenOfferings.current = new Set(offerings.map((o) => o.id));
    if (!newest) return;
    setRippleId(newest.id);
    const timer = setTimeout(() => setRippleId(null), 950);
    return () => clearTimeout(timer);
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

  const debrisCount = Math.round(weedDecay * 7);
  const [toolOut, setToolOut] = useState(false);
  const [toolShake, setToolShake] = useState(0);
  const [sweepKey, setSweepKey] = useState(0);
  const toolTimers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const finishCleaning = useCallback(() => {
    playAirClear();
    softHaptic(15);
    onCleaned();
    toolTimers.current.push(setTimeout(() => setToolOut(false), 1600));
  }, [playAirClear, onCleaned]);

  const startCleaning = useCallback(() => {
    softHaptic(15);
    toolTimers.current.forEach(clearTimeout);
    toolTimers.current = [];
    setToolOut(true);
    setToolShake((n) => n + 1);
    if (debrisCount > 0) {
      setSweepKey((k) => k + 1);
    } else {
      toolTimers.current.push(setTimeout(finishCleaning, 700));
    }
  }, [debrisCount, finishCleaning]);

  useEffect(() => {
    const timers = toolTimers.current;
    return () => timers.forEach(clearTimeout);
  }, []);

  useImperativeHandle(ref, () => ({
    captureSnapshot: async () => {
      if (!rootRef.current) return null;
      try {
        return await toPng(rootRef.current, {
          cacheBust: true,
          pixelRatio: 1.5,
          backgroundColor: "#faf8f5",
          filter: (node) =>
            !(node instanceof HTMLElement && node.dataset.noCapture != null),
        });
      } catch {
        return grave.sitePhotoBase64 || displayPhotos[0] || layout.src;
      }
    },
    playAirClear,
    offeringSlots: (presetId) => {
      const map = toSceneRef.current;
      if (FLOWER_PRESETS.includes(presetId) && layout.vases) {
        const slots = layout.vases.map(map);
        const free = slots.filter(
          (s) =>
            !offerings.some(
              (o) =>
                FLOWER_PRESETS.includes(o.presetId) &&
                o.x != null &&
                o.y != null &&
                Math.abs(o.x - s.x) < 3 &&
                Math.abs(o.y - s.y) < 3
            )
        );
        if (free.length > 0) return free;
      }
      const a = layout.offeringArea;
      const i = offerings.length;
      const cols = 4;
      const col = i % cols;
      const row = Math.floor(i / cols) % 3;
      return [
        map({
          x: a.x0 + ((col + 0.5) / cols) * (a.x1 - a.x0),
          y: a.y0 + ((row + 0.5) / 3) * (a.y1 - a.y0),
        }),
      ];
    },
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
      className={`relative h-[100dvh] w-full overflow-hidden ${
        isFrame ? "bg-gradient-to-b from-bg to-bg-soft" : "bg-[#1a1814]"
      }`}
    >
      {isFrame ? (
        <FrameScene
          photo={portrait}
          fading={photoFading}
          title={titleLine}
          offerings={offerings}
          debug={debug}
          rippleId={rippleId}
          label={locale === "ja" ? "写真" : "Portrait"}
          tidyLabel={dict.tidyOffering}
          onTap={cyclePortrait}
          onTidy={onTidy}
        />
      ) : (
        <>
      {layout.fit && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={basePhoto}
          alt=""
          aria-hidden
          className="absolute inset-0 h-full w-full scale-110 object-cover blur-2xl"
          draggable={false}
        />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={basePhoto}
        alt=""
        className={
          box
            ? "absolute max-w-none"
            : "absolute inset-0 h-full w-full object-cover"
        }
        style={
          box
            ? {
                left: box.left,
                top: box.top,
                width: box.width,
                height: box.height,
                ...(layout.fit
                  ? {
                      maskImage:
                        "linear-gradient(to bottom, transparent 0%, #000 14%, #000 90%, transparent 100%)",
                      WebkitMaskImage:
                        "linear-gradient(to bottom, transparent 0%, #000 14%, #000 90%, transparent 100%)",
                    }
                  : {}),
              }
            : { objectPosition: `${layout.posX}% ${layout.posY}%` }
        }
        draggable={false}
      />

      {/* Light top veil */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[24%] bg-gradient-to-b from-[rgba(250,248,245,0.45)] to-transparent" />

      {/* Soft bottom veil for dock readability */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[28%] bg-gradient-to-t from-[rgba(250,248,245,0.55)] via-[rgba(250,248,245,0.18)] to-transparent" />
        </>
      )}

      <header className="absolute inset-x-0 top-0 z-40 px-4 pt-[max(0.9rem,env(safe-area-inset-top))]">
        <div className="relative mx-auto max-w-sm rounded-md border border-line bg-[rgba(250,248,245,0.78)] px-4 py-3.5 text-center backdrop-blur-sm">
          <button
            type="button"
            data-no-capture
            onClick={() => setMenuOpen((v) => !v)}
            className="tap-target absolute right-1 top-1 flex items-center justify-center text-ink/70"
            aria-label={dict.menuAria}
            aria-expanded={menuOpen}
          >
            <Menu size={18} strokeWidth={1.4} />
          </button>
          <p className="font-sans text-xs font-medium tracking-[0.18em] text-ink">
            {dict.appShortName}
          </p>
          <p className="mt-0.5 font-serif text-xs tracking-wider text-ink-muted">
            {dict.tagline}
          </p>

          <div className="mt-3 border-t border-line pt-3">
            <h1 className="font-serif text-[1.75rem] font-medium leading-snug tracking-wider text-ink sm:text-3xl">
              {titleLine}
            </h1>
            {grave.kaimyo && (
              <p className="mt-1 font-serif text-sm font-medium tracking-wider text-ink-muted">
                {grave.kaimyo}
              </p>
            )}
            <p className="mt-2 font-serif text-sm font-medium leading-relaxed tracking-wide text-ink sm:text-base">
              {deathLabel}
              {locale === "ja" ? ` ${dict.deathSuffix}` : ` · ${dict.deathSuffix}`}
              {" | "}
              {milestoneLine}
            </p>
            {info.wouldBeAge != null && (
              <p className="mt-1 font-serif text-sm tracking-wide text-ink-muted">
                {fill(dict.wouldBeAge, { age: info.wouldBeAge })}
              </p>
            )}
          </div>

          {menuOpen && (
            <div data-no-capture className="animate-fade-in absolute right-0 top-full z-50 mt-2 w-60 rounded-md border border-line bg-bg py-1 text-left">
              <Link
                href="/help"
                className="tap-target flex items-center gap-3 px-4 py-3 font-sans text-sm text-ink"
                onClick={() => setMenuOpen(false)}
              >
                <CircleHelp size={16} strokeWidth={1.4} className="text-ink-muted" />
                {dict.helpLink}
              </Link>
              <button
                type="button"
                className="tap-target flex w-full items-center gap-3 px-4 py-3 font-sans text-sm text-ink"
                onClick={() => {
                  setMenuOpen(false);
                  onShare();
                }}
              >
                <Share2 size={16} strokeWidth={1.4} className="text-ink-muted" />
                {dict.shareCardMenu}
              </button>
              {graves.length > 1 && (
                <div className="mt-1 border-t border-line pt-2">
                  <p className="px-4 pb-1 font-sans text-xs tracking-wide text-ink-faint">
                    {dict.switchSpace}
                  </p>
                  {graves.map((g) => {
                    const active = g.id === grave.id;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        className={`tap-target flex w-full items-center gap-3 px-4 py-2.5 font-serif text-sm ${
                          active ? "text-ink" : "text-ink-muted"
                        }`}
                        onClick={() => {
                          setMenuOpen(false);
                          if (!active) onSelectGrave(g.id);
                        }}
                      >
                        <span className="w-4 text-accent">
                          {active && <Check size={14} strokeWidth={1.6} />}
                        </span>
                        {`${g.relationship} ${g.nickname || g.name}`.trim()}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      {menuOpen && (
        <button
          type="button"
          aria-hidden
          tabIndex={-1}
          className="absolute inset-0 z-[35] cursor-default"
          onClick={() => setMenuOpen(false)}
        />
      )}

      {!isFrame && (
        <>
      {portrait && (
        <DraggablePortrait
          src={portrait}
          fading={photoFading}
          sceneRef={rootRef}
          initialX={grave.portraitX ?? layout.portrait.x}
          initialY={grave.portraitY ?? layout.portrait.y}
          initialScale={grave.portraitScale ?? 1}
          label={locale === "ja" ? "写真" : "Portrait"}
          onTap={cyclePortrait}
          onCommit={onPortraitChange}
        />
      )}

      {/* Offerings — pedestal / incense area */}
      <div className="pointer-events-none absolute inset-0 z-30">
        {offerings.map((o, index) => (
          <GardenOffering
            key={o.id}
            offering={o}
            index={index}
            debug={debug}
            showRipple={rippleId === o.id}
            fadedHint={dict.fadedHint}
            tidyLabel={dict.tidyOffering}
            tidyHint={dict.tidyHint}
            sceneRef={rootRef}
            onTidy={onTidy}
            onMove={onMoveOffering}
            size={layout.offeringSize}
          />
        ))}
      </div>

      <PolishOverlay
        dust={dustDecay}
        hint={dict.polishHint}
        onPolished={() => {
          softHaptic(15);
          onPolished();
        }}
      />

      <WeedLayer
        key={layout.src}
        decay={weedDecay}
        seed={seed}
        hint=""
        kind={debrisKind}
        zones={layout.weedZones}
        toScene={toScene}
        sweepKey={sweepKey}
        onAllCleared={finishCleaning}
      />

      {toolOut && (
        <CleaningTool
          at={toScene(layout.tool)}
          shakeKey={toolShake}
          label={dict.cleanWeeds}
          onTap={() => {
            setToolShake((n) => n + 1);
            softHaptic(8);
            if (debrisCount > 0) setSweepKey((k) => k + 1);
          }}
        />
      )}
        </>
      )}

      {airClear && (
        <div
          aria-hidden
          className="animate-air-clear pointer-events-none absolute inset-0 z-40 bg-[radial-gradient(ellipse_at_center,rgba(250,248,245,0.5)_0%,transparent_70%)]"
        />
      )}

      {lingerText && (
        <p
          data-no-capture
          className="animate-linger-text pointer-events-none absolute inset-x-0 top-[44%] z-50 flex justify-center"
        >
          <span className="rounded-full border border-line bg-[rgba(250,248,245,0.88)] px-6 py-2.5 font-serif text-lg font-medium tracking-wider text-ink backdrop-blur-sm">
            {lingerText}
          </span>
        </p>
      )}

      {/* Hint + floating dock */}
      <div
        data-no-capture
        className="absolute inset-x-0 bottom-0 z-40 px-3 pb-[max(0.85rem,env(safe-area-inset-bottom))]"
      >
        {!isFrame && weedDecay > 0.08 && (
          <p className="mb-2 text-center font-sans text-[11px] tracking-wide text-ink/65">
            {dict.weedsHint}
          </p>
        )}
        <nav className="mx-auto flex max-w-md items-stretch gap-1 rounded-2xl border border-line/80 bg-[rgba(250,248,245,0.72)] px-1.5 py-2 backdrop-blur-md sm:max-w-lg">
          <DockBtn
            icon={<Leaf size={20} strokeWidth={1.4} />}
            label={dict.cleanWeeds}
            onClick={() => {
              if (isFrame) {
                softHaptic(15);
                playAirClear();
                onCleaned();
              } else {
                startCleaning();
              }
            }}
          />
          <DockBtn
            icon={<Flower2 size={20} strokeWidth={1.4} />}
            label={dict.placeOffering}
            onClick={onOffer}
          />
          <DockBtn
            icon={<CalendarDays size={20} strokeWidth={1.4} />}
            label={dict.navLog}
            onClick={onOpenLog}
          />
          <DockBtn
            icon={<Settings size={20} strokeWidth={1.4} />}
            label={dict.navSettings}
            onClick={onOpenSettings}
          />
        </nav>
      </div>
    </div>
  );
});

function CleaningTool({
  at,
  shakeKey,
  label,
  onTap,
}: {
  at: Point;
  shakeKey: number;
  label: string;
  onTap: () => void;
}) {
  return (
    <button
      type="button"
      data-no-capture
      aria-label={label}
      onClick={onTap}
      className="animate-fade-in absolute z-[35] touch-manipulation"
      style={{
        left: `${at.x}%`,
        top: `${at.y}%`,
        transform: "translate(-50%, -100%)",
      }}
    >
      <span key={shakeKey} className="animate-tool-shake relative block">
        <span
          aria-hidden
          className="absolute -bottom-1 left-1/2 h-2.5 w-[80%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.18)_0%,rgba(0,0,0,0.1)_45%,transparent_72%)]"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/cleaning/teoke.png"
          alt=""
          draggable={false}
          className="relative block h-16 w-auto max-w-none"
        />
      </span>
    </button>
  );
}

/** Thin wisps of incense smoke with a slow turbulent sway. */
function IncenseSmoke({ height }: { height: number }) {
  const id = useId().replace(/:/g, "");
  const wisps = [
    { d: "M20 78 C 16 62, 25 52, 19 38 S 22 14, 18 2", delay: "0s", drift: "5px" },
    { d: "M22 78 C 27 64, 18 54, 24 40 S 20 18, 25 4", delay: "1.4s", drift: "-4px" },
    { d: "M21 78 C 18 66, 24 58, 20 46 S 26 24, 21 10", delay: "2.8s", drift: "3px" },
  ];
  return (
    <svg
      aria-hidden
      viewBox="0 0 40 80"
      className="pointer-events-none absolute bottom-[90%] left-1/2 z-[2] -translate-x-1/2 overflow-visible"
      style={{ width: height * 0.5, height }}
    >
      <defs>
        <filter id={`smoke-${id}`} x="-50%" y="-20%" width="200%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035 0.08" numOctaves="2" seed="3">
            <animate
              attributeName="baseFrequency"
              dur="9s"
              values="0.035 0.08;0.045 0.06;0.035 0.08"
              repeatCount="indefinite"
            />
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" scale="7" />
          <feGaussianBlur stdDeviation="0.9" />
        </filter>
      </defs>
      <g filter={`url(#smoke-${id})`}>
        {wisps.map((w) => (
          <path
            key={w.delay}
            d={w.d}
            className="smoke-wisp"
            style={
              {
                animationDelay: w.delay,
                "--smoke-drift": w.drift,
              } as React.CSSProperties
            }
            fill="none"
            stroke="rgba(245,243,238,0.85)"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        ))}
      </g>
    </svg>
  );
}

function FrameScene({
  photo,
  fading,
  title,
  offerings,
  debug,
  rippleId,
  label,
  tidyLabel,
  onTap,
  onTidy,
}: {
  photo?: string;
  fading: boolean;
  title: string;
  offerings: OfferingItem[];
  debug: number;
  rippleId: string | null;
  label: string;
  tidyLabel: string;
  onTap: () => void;
  onTidy: (id: string) => void;
}) {
  return (
    <div className="absolute inset-x-0 bottom-[15%] top-[26%] z-20 flex flex-col items-center justify-center px-6">
      <button
        type="button"
        onClick={onTap}
        aria-label={label}
        className="border border-line bg-white p-3 touch-manipulation"
      >
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photo}
            alt=""
            className={`block aspect-[3/4] w-[min(58vw,240px)] object-cover photo-crossfade ${
              fading ? "opacity-0" : "opacity-100"
            }`}
            draggable={false}
          />
        ) : (
          <span className="flex aspect-[3/4] w-[min(58vw,240px)] items-center justify-center bg-bg font-serif text-sm tracking-wider text-ink-faint">
            {title}
          </span>
        )}
      </button>

      {offerings.length > 0 && (
        <div className="mt-5 flex max-w-[min(80vw,320px)] flex-wrap items-end justify-center gap-x-3 gap-y-2">
          {offerings.map((o) => {
            const age = daysBetween(new Date(o.placedAt), new Date()) + debug;
            const faded = age >= OFFERING_FADE_DAYS;
            return (
              <button
                key={o.id}
                type="button"
                onClick={() => onTidy(o.id)}
                title={o.memo || tidyLabel}
                aria-label={o.memo || tidyLabel}
                className={`tap-target flex items-center justify-center touch-manipulation ${
                  rippleId === o.id ? "animate-offering-settle" : ""
                }`}
                style={{ opacity: faded ? 0.45 : 1 }}
              >
                <OfferingIcon
                  presetId={o.presetId}
                  photo={o.photoBase64}
                  size={40}
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

const PORTRAIT_MIN_SCALE = 0.6;
const PORTRAIT_MAX_SCALE = 2.2;

function clampScale(s: number) {
  return Math.min(PORTRAIT_MAX_SCALE, Math.max(PORTRAIT_MIN_SCALE, s));
}

function DraggablePortrait({
  src,
  fading,
  sceneRef,
  initialX,
  initialY,
  initialScale,
  label,
  onTap,
  onCommit,
}: {
  src: string;
  fading: boolean;
  sceneRef: React.RefObject<HTMLDivElement | null>;
  initialX: number;
  initialY: number;
  initialScale: number;
  label: string;
  onTap: () => void;
  onCommit: (x: number, y: number, scale: number) => void;
}) {
  const [pos, setPos] = useState({ x: initialX, y: initialY });
  const [scale, setScale] = useState(clampScale(initialScale));
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{
    startX: number;
    startY: number;
    offsetX: number;
    offsetY: number;
    pinchStartDist: number;
    pinchStartScale: number;
    moved: boolean;
    pinched: boolean;
  } | null>(null);
  const latest = useRef({ x: initialX, y: initialY, scale: clampScale(initialScale) });

  const toPercent = (clientX: number, clientY: number) => {
    const el = sceneRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: Math.min(94, Math.max(6, ((clientX - rect.left) / rect.width) * 100)),
      y: Math.min(92, Math.max(20, ((clientY - rect.top) / rect.height) * 100)),
    };
  };

  const pinchDistance = () => {
    const pts = [...pointers.current.values()];
    if (pts.length < 2) return 0;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  };

  return (
    <button
      type="button"
      aria-label={label}
      className="absolute z-30 touch-none select-none"
      style={{
        left: `${pos.x}%`,
        top: `${pos.y}%`,
        transform: `translate(-50%, -50%) scale(${scale})`,
      }}
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

        const p = toPercent(e.clientX, e.clientY);
        if (pointers.current.size === 1) {
          gesture.current = {
            startX: e.clientX,
            startY: e.clientY,
            offsetX: p ? latest.current.x - p.x : 0,
            offsetY: p ? latest.current.y - p.y : 0,
            pinchStartDist: 0,
            pinchStartScale: latest.current.scale,
            moved: false,
            pinched: false,
          };
        } else if (pointers.current.size === 2 && gesture.current) {
          gesture.current.pinchStartDist = pinchDistance();
          gesture.current.pinchStartScale = latest.current.scale;
          gesture.current.pinched = true;
        }
      }}
      onPointerMove={(e) => {
        const g = gesture.current;
        if (!g || !pointers.current.has(e.pointerId)) return;
        pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (pointers.current.size >= 2 && g.pinchStartDist > 0) {
          const next = clampScale(
            g.pinchStartScale * (pinchDistance() / g.pinchStartDist)
          );
          latest.current.scale = next;
          setScale(next);
          return;
        }

        if (g.pinched) return;
        if (Math.hypot(e.clientX - g.startX, e.clientY - g.startY) > 8) {
          g.moved = true;
        }
        if (!g.moved) return;
        const p = toPercent(e.clientX, e.clientY);
        if (!p) return;
        const next = {
          x: Math.min(94, Math.max(6, p.x + g.offsetX)),
          y: Math.min(92, Math.max(20, p.y + g.offsetY)),
        };
        latest.current.x = next.x;
        latest.current.y = next.y;
        setPos(next);
      }}
      onPointerUp={(e) => {
        pointers.current.delete(e.pointerId);
        try {
          (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
        const g = gesture.current;
        if (!g) return;
        if (pointers.current.size === 1) {
          // Pinch ended with one finger left — keep gesture, no drag resume
          g.pinchStartDist = 0;
          return;
        }
        if (pointers.current.size > 0) return;
        gesture.current = null;
        if (g.moved || g.pinched) {
          onCommit(latest.current.x, latest.current.y, latest.current.scale);
        } else {
          onTap();
        }
      }}
      onPointerCancel={(e) => {
        pointers.current.delete(e.pointerId);
        if (pointers.current.size === 0) gesture.current = null;
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        className={`h-[5.2rem] w-[4rem] rounded-sm object-cover photo-crossfade sm:h-24 sm:w-[4.5rem] ${
          fading ? "opacity-0" : "opacity-100"
        }`}
        draggable={false}
      />
    </button>
  );
}

function DockBtn({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="tap-target flex flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 font-sans text-[11px] text-ink-muted transition active:bg-white/40"
    >
      <span className="text-ink/80">{icon}</span>
      <span className="leading-tight tracking-wide">{label}</span>
    </button>
  );
}

function GardenOffering({
  offering: o,
  index,
  debug,
  showRipple,
  fadedHint,
  tidyLabel,
  tidyHint,
  sceneRef,
  onTidy,
  onMove,
  size,
}: {
  offering: OfferingItem;
  index: number;
  debug: number;
  showRipple: boolean;
  fadedHint: string;
  tidyLabel: string;
  tidyHint: string;
  sceneRef: React.RefObject<HTMLDivElement | null>;
  onTidy: (id: string) => void;
  onMove: (id: string, x: number, y: number) => void;
  size: number;
}) {
  const age = daysBetween(new Date(o.placedAt), new Date()) + debug;
  const faded = age >= OFFERING_FADE_DAYS;
  const jitter = offeringJitter(o.id);
  // Pedestal-biased defaults for the photo composition
  const fallback = useMemo(() => {
    const base = defaultOfferingPos(o.id, index);
    return {
      x: Math.min(72, Math.max(28, 38 + (index % 4) * 8 + (base.x - 50) * 0.15)),
      y: Math.min(68, Math.max(52, 58 + Math.floor(index / 4) * 4 + (base.y - 80) * 0.1)),
    };
  }, [o.id, index]);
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
    setPos({ x: o.x ?? fallback.x, y: o.y ?? fallback.y });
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
      className="pointer-events-auto absolute touch-none select-none"
      style={{
        left: `${pos.x}%`,
        top: `${pos.y}%`,
        opacity: faded ? 0.45 : 1,
        transform: `translate(-50%, -100%) rotate(${jitter.rotate}deg)`,
        transformOrigin: "50% 100%",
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
      <span className="animate-offering-settle relative flex flex-col items-center">
        {showRipple && (
          <span
            aria-hidden
            className="animate-offering-ripple pointer-events-none absolute left-1/2 top-1/2 z-0 h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full border border-accent-soft/50"
          />
        )}
        {!lifting && (
          <span
            aria-hidden
            className="pointer-events-none absolute -bottom-[3px] left-1/2 z-0 h-[7px] w-[78%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.18)_0%,rgba(0,0,0,0.1)_45%,transparent_72%)]"
          />
        )}
        {o.presetId === "incense" && !faded && (
          <IncenseSmoke height={size * 1.4} />
        )}
        <OfferingIcon
          presetId={o.presetId}
          photo={o.photoBase64}
          size={size}
          className="relative z-[1] block"
        />
        {o.memo && (
          <span className="absolute left-1/2 top-full z-[1] mt-0.5 w-max max-w-[6rem] -translate-x-1/2 truncate rounded-sm bg-[rgba(250,248,245,0.82)] px-1.5 text-center font-sans text-[10px] text-ink">
            {o.memo}
          </span>
        )}
      </span>
    </button>
  );
}
