"use client";

import { useRef, useState } from "react";
import { X } from "lucide-react";
import { t } from "@/i18n";
import { softHaptic } from "@/lib/haptic";
import { canUseFeature } from "@/lib/premium";
import type { Locale, OfferingPresetId } from "@/lib/types";
import { ImageIcon } from "lucide-react";
import { OFFERING_PRESETS, OfferingIcon } from "./OfferingIcon";

export function OfferingPicker({
  open,
  locale,
  premiumUnlocked,
  onClose,
  onPlace,
}: {
  open: boolean;
  locale: Locale;
  premiumUnlocked: boolean;
  onClose: () => void;
  onPlace: (
    presetId: OfferingPresetId,
    memo: string | undefined,
    photoBase64: string | undefined
  ) => void;
}) {
  const dict = t(locale);
  const [selected, setSelected] = useState<OfferingPresetId>("flowers");
  const [memo, setMemo] = useState("");
  const [customPhoto, setCustomPhoto] = useState<string | undefined>();
  const fileRef = useRef<HTMLInputElement>(null);
  const allowCustom = canUseFeature("custom_offering_photo", premiumUnlocked);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/20 p-4 sm:items-center">
      <div className="animate-fade-in w-full max-w-md rounded-md border border-line bg-paper p-5">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-serif text-lg tracking-wider text-ink">
            {dict.offeringTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="tap-target flex items-center justify-center text-ink-muted hover:text-ink"
            aria-label={dict.close}
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {OFFERING_PRESETS.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setSelected(id);
                setCustomPhoto(undefined);
              }}
              className={`flex min-h-[88px] flex-col items-center justify-end gap-1.5 rounded-md px-1 pb-2 pt-3 text-center font-sans text-xs transition ${
                selected === id && !customPhoto
                  ? "bg-bg-soft ring-1 ring-accent"
                  : "hover:bg-bg-soft/60"
              }`}
            >
              <span className="flex h-12 items-end justify-center">
                <OfferingIcon presetId={id} size={48} />
              </span>
              <span className="text-ink-muted">{dict.offerings[id]}</span>
            </button>
          ))}
          {allowCustom && (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className={`flex min-h-[88px] flex-col items-center justify-end gap-1.5 rounded-md px-1 pb-2 pt-3 text-center font-sans text-xs transition ${
                customPhoto
                  ? "bg-bg-soft ring-1 ring-accent"
                  : "hover:bg-bg-soft/60"
              }`}
            >
              <span className="flex h-12 items-end justify-center text-ink-muted">
                {customPhoto ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={customPhoto}
                    alt=""
                    className="h-10 w-10 rounded-sm border border-line object-cover"
                  />
                ) : (
                  <ImageIcon size={26} strokeWidth={1.3} />
                )}
              </span>
              <span className="text-ink-muted">{dict.customPhoto}</span>
            </button>
          )}
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
              setCustomPhoto(String(reader.result));
              setSelected("custom");
            };
            reader.readAsDataURL(file);
          }}
        />

        <label className="mt-5 block font-sans text-xs text-ink-muted">
          {dict.offeringMemo}
          <input
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            placeholder={dict.offeringMemoPlaceholder}
            className="mt-1.5 w-full rounded-md border border-line bg-bg px-3 py-3 text-sm text-ink outline-none focus:border-accent"
          />
        </label>

        <button
          type="button"
          className="tap-target mt-5 w-full rounded-md bg-accent py-3 font-sans text-sm text-paper transition hover:bg-accent/90"
          onClick={() => {
            softHaptic(15);
            onPlace(
              customPhoto ? "custom" : selected,
              memo.trim() || undefined,
              customPhoto
            );
            setMemo("");
            setCustomPhoto(undefined);
            onClose();
          }}
        >
          {dict.place}
        </button>
      </div>
    </div>
  );
}
