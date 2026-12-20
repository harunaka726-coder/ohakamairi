"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Share2, X } from "lucide-react";
import { toPng } from "html-to-image";
import { t } from "@/i18n";
import { track } from "@/lib/analytics";
import { daysBetween, formatDotDate } from "@/lib/dates";
import { getDisplayPhotos, pickRandomPhoto } from "@/lib/photos";
import type { GraveProfile, Locale, OfferingItem } from "@/lib/types";
import { OFFERING_FADE_DAYS } from "@/lib/types";
import { GraveVisual } from "./GraveVisual";
import { OfferingIcon } from "./OfferingIcon";

export function ShareCard({
  open,
  grave,
  offerings,
  locale,
  snapshot,
  onClose,
}: {
  open: boolean;
  grave: GraveProfile;
  offerings: OfferingItem[];
  locale: Locale;
  /** Capture of the live scene; null while capturing, undefined to fall back to the drawn card. */
  snapshot?: string | null;
  onClose: () => void;
}) {
  const dict = t(locale);
  const cardRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [photo] = useState(() => pickRandomPhoto(getDisplayPhotos(grave)));

  useEffect(() => {
    if (open) track("share_card_generated");
  }, [open]);

  if (!open) return null;

  const capture = async () => {
    if (!cardRef.current) throw new Error("no card");
    return toPng(cardRef.current, {
      cacheBust: true,
      pixelRatio: 2,
      backgroundColor: "#f3eee6",
    });
  };

  const download = async () => {
    setBusy(true);
    setStatus(null);
    try {
      const dataUrl = await capture();
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `pocket-memorial-${formatDotDate(new Date()).replace(/\./g, "")}.png`;
      a.click();
      setStatus(dict.shareSaved);
    } catch {
      setStatus(dict.shareFailed);
    } finally {
      setBusy(false);
    }
  };

  const share = async () => {
    setBusy(true);
    setStatus(null);
    try {
      const dataUrl = await capture();
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], "pocket-memorial.png", {
        type: "image/png",
      });
      const text = `${dict.shareMessage} — ${grave.nickname || grave.name}`;

      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: dict.appShortName,
          text,
        });
        setStatus(dict.shareDone);
      } else if (navigator.share) {
        await navigator.share({ title: dict.appShortName, text });
        await download();
      } else {
        await download();
      }
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") {
        setStatus(null);
      } else {
        setStatus(dict.shareFailed);
      }
    } finally {
      setBusy(false);
    }
  };

  const visibleOfferings = offerings.filter((o) => {
    const age = daysBetween(new Date(o.placedAt), new Date());
    return age < OFFERING_FADE_DAYS + 3;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/35 p-4 backdrop-blur-[2px]">
      <div className="animate-fade-in flex max-h-[92dvh] w-full max-w-sm flex-col">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm text-ink-muted">{dict.shareTitle}</h2>
          <button
            type="button"
            onClick={onClose}
            className="tap-target flex items-center justify-center text-ink-muted hover:text-ink"
            aria-label={dict.close}
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div
            ref={cardRef}
            className="overflow-hidden rounded-md border border-line bg-[#faf8f5] px-5 pb-6 pt-5 text-center"
          >
            <p className="font-sans text-[10px] tracking-[0.28em] text-ink-faint">
              {dict.appShortName}
            </p>
            <p className="mt-3 font-serif text-lg leading-relaxed tracking-wider text-ink">
              {dict.shareMessage}
            </p>

            {snapshot !== undefined ? (
              <div className="mx-auto mt-4 w-full max-w-[260px] overflow-hidden rounded-md border border-line bg-bg-soft">
                {snapshot ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={snapshot} alt="" className="block w-full" />
                ) : (
                  <div className="flex aspect-[9/16] items-center justify-center font-serif text-sm text-ink-faint">
                    …
                  </div>
                )}
              </div>
            ) : (
            <div className="relative mx-auto mt-4 aspect-[3/4] w-full max-w-[260px] overflow-hidden rounded-md border border-line bg-gradient-to-b from-[#ebe4d8] via-[#e7dfd2] to-[#d5cbb8]">
              <div className="absolute inset-x-0 bottom-0 h-[40%] bg-gradient-to-t from-[#c9b89a]/70 to-transparent" />
              <div className="absolute inset-0 flex scale-[0.72] flex-col items-center justify-center">
                <GraveVisual
                  grave={grave}
                  photo={photo}
                  kaimyo={grave.kaimyo}
                  fullBleed={grave.style === "real"}
                />
              </div>
              {visibleOfferings.length > 0 && (
                <div className="absolute bottom-[10%] left-1/2 flex -translate-x-1/2 items-end gap-2">
                  {visibleOfferings.slice(0, 4).map((o) => (
                    <OfferingIcon
                      key={o.id}
                      presetId={o.presetId}
                      photo={o.photoBase64}
                      size={34}
                    />
                  ))}
                </div>
              )}
            </div>
            )}

            <p className="mt-4 font-serif text-sm tracking-wider text-ink-muted">
              {grave.nickname || grave.name}
            </p>
            <p className="mt-1 font-sans text-xs text-ink-faint">
              {formatDotDate(new Date())}
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={busy || snapshot === null}
            onClick={share}
            className="tap-target flex items-center justify-center gap-1.5 rounded-md bg-accent py-3 font-sans text-sm text-paper disabled:opacity-60"
          >
            <Share2 size={15} strokeWidth={1.5} />
            {dict.shareAction}
          </button>
          <button
            type="button"
            disabled={busy || snapshot === null}
            onClick={download}
            className="tap-target flex items-center justify-center gap-1.5 rounded-md border border-line bg-paper py-3 font-sans text-sm text-ink-muted disabled:opacity-60"
          >
            <Download size={15} strokeWidth={1.5} />
            {dict.shareDownload}
          </button>
        </div>

        {status && (
          <p className="mt-2 text-center text-xs text-ink-faint">{status}</p>
        )}
        <p className="mt-2 text-center text-[11px] text-ink-faint">
          {dict.copyHint}
        </p>
      </div>
    </div>
  );
}
