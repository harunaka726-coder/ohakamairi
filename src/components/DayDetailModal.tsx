"use client";

import { useEffect, useState } from "react";
import { Download, Share2, X } from "lucide-react";
import { t } from "@/i18n";
import { formatDotDate } from "@/lib/dates";
import { downloadDataUrl, shareDataUrl } from "@/lib/shareImage";
import type { Locale, VisitLog } from "@/lib/types";

export function DayDetailModal({
  open,
  date,
  log,
  locale,
  onClose,
}: {
  open: boolean;
  date: string;
  log: VisitLog | null;
  locale: Locale;
  onClose: () => void;
}) {
  const dict = t(locale);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    setStatus(null);
  }, [date]);

  if (!open) return null;

  const ext = /^data:image\/jpe?g/.test(log?.snapshotBase64 ?? "") ? "jpg" : "png";
  const filename = `pocket-memorial-${date.replace(/-/g, "")}.${ext}`;

  const onShare = async (dataUrl: string) => {
    setBusy(true);
    setStatus(null);
    try {
      const result = await shareDataUrl(
        dataUrl,
        filename,
        dict.appShortName,
        `${dict.shareMessage} — ${formatDotDate(date)}`
      );
      if (result === "shared") setStatus(dict.shareDone);
      if (result === "saved") setStatus(dict.shareSaved);
    } catch {
      setStatus(dict.shareFailed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/20 p-4">
      <div className="animate-fade-in w-full max-w-sm rounded-md border border-line bg-paper p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-serif text-sm tracking-wider text-ink-muted">
              {dict.calendarDayTitle}
            </h2>
            <p className="mt-0.5 font-sans text-xs text-ink-faint">
              {formatDotDate(date)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="tap-target flex items-center justify-center text-ink-muted hover:text-ink"
            aria-label={dict.close}
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        </div>

        {log?.snapshotBase64 ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={log.snapshotBase64}
              alt=""
              className="w-full rounded-md border border-line object-cover"
            />
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void onShare(log.snapshotBase64!)}
                className="tap-target flex items-center justify-center gap-1.5 rounded-md bg-accent py-3 font-sans text-sm text-paper disabled:opacity-60"
              >
                <Share2 size={15} strokeWidth={1.5} />
                {dict.shareAction}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  downloadDataUrl(log.snapshotBase64!, filename);
                  setStatus(dict.shareSaved);
                }}
                className="tap-target flex items-center justify-center gap-1.5 rounded-md border border-line bg-paper py-3 font-sans text-sm text-ink-muted disabled:opacity-60"
              >
                <Download size={15} strokeWidth={1.5} />
                {dict.shareDownload}
              </button>
            </div>
            {status && (
              <p className="mt-2 text-center font-sans text-xs text-ink-faint">
                {status}
              </p>
            )}
          </>
        ) : (
          <div className="flex aspect-[3/4] items-center justify-center rounded-md border border-line bg-bg-soft font-sans text-sm text-ink-faint">
            {dict.calendarNoSnapshot}
          </div>
        )}

        {log?.memo && (
          <p className="mt-4 font-serif text-sm leading-relaxed tracking-wide text-ink">
            {log.memo}
          </p>
        )}
        {log?.note && (
          <p className="mt-2 font-sans text-xs leading-relaxed text-ink-muted">
            {log.note}
          </p>
        )}
        {!log && (
          <p className="mt-3 text-center font-sans text-xs text-ink-faint">
            {dict.calendarNoSnapshot}
          </p>
        )}
      </div>
    </div>
  );
}
