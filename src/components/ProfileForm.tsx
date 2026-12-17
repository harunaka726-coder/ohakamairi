"use client";

import { useRef, useState } from "react";
import { ArrowLeft, X } from "lucide-react";
import { fill, t } from "@/i18n";
import { compressImageFile } from "@/lib/image";
import { canUseFeature, photoLimit } from "@/lib/premium";
import { getGravePhotos, photosForSave } from "@/lib/photos";
import { uid } from "@/lib/storage";
import type {
  CustomAnniversary,
  DateParts,
  GraveProfile,
  GraveStyle,
  Locale,
  MilestoneMode,
} from "@/lib/types";

const fieldClass =
  "w-full rounded-xl border border-line bg-bg px-3 py-2.5 text-sm text-ink outline-none focus:border-accent-soft";

type FormState = {
  name: string;
  nickname: string;
  kaimyo: string;
  relationship: string;
  relationshipIsOther: boolean;
  deathDate: DateParts;
  birthDate: DateParts | null;
  useBirth: boolean;
  photos: string[];
  sitePhotoBase64?: string;
  anniversaries: CustomAnniversary[];
  style: GraveStyle;
  milestoneMode: MilestoneMode;
};

function emptyForm(): FormState {
  const now = new Date();
  return {
    name: "",
    nickname: "",
    kaimyo: "",
    relationship: "",
    relationshipIsOther: false,
    deathDate: {
      year: now.getFullYear() - 1,
      month: now.getMonth() + 1,
      day: now.getDate(),
    },
    birthDate: null,
    useBirth: false,
    photos: [],
    sitePhotoBase64: undefined,
    anniversaries: [],
    style: "japanese",
    milestoneMode: "japanese",
  };
}

function fromGrave(g: GraveProfile, presets: string[]): FormState {
  const otherLabel = presets[presets.length - 1];
  const fixed = presets.slice(0, -1);
  const isOther = !!g.relationship && !fixed.includes(g.relationship);
  return {
    name: g.name,
    nickname: g.nickname ?? "",
    kaimyo: g.kaimyo ?? "",
    relationship: g.relationship,
    relationshipIsOther: isOther || g.relationship === otherLabel,
    deathDate: { ...g.deathDate },
    birthDate: g.birthDate ? { ...g.birthDate } : null,
    useBirth: !!g.birthDate,
    photos: getGravePhotos(g),
    sitePhotoBase64: g.sitePhotoBase64,
    anniversaries: g.anniversaries ? [...g.anniversaries] : [],
    style: g.style,
    milestoneMode: g.milestoneMode,
  };
}

export function ProfileForm({
  locale,
  initial,
  premiumUnlocked = true,
  onCancel,
  onSubmit,
}: {
  locale: Locale;
  initial?: GraveProfile;
  premiumUnlocked?: boolean;
  onCancel?: () => void;
  onSubmit: (
    data: Omit<
      GraveProfile,
      | "id"
      | "createdAt"
      | "updatedAt"
      | "lastCleanedAt"
      | "lastPolishedAt"
      | "debugExtraDays"
    >
  ) => void;
}) {
  const dict = t(locale);
  const presets = dict.relationshipPresets;
  const otherLabel = presets[presets.length - 1];
  const [form, setForm] = useState<FormState>(
    initial ? fromGrave(initial, presets) : emptyForm()
  );
  const fileRef = useRef<HTMLInputElement>(null);
  const siteRef = useRef<HTMLInputElement>(null);
  const allowReal = canUseFeature("real_grave_photo", premiumUnlocked);
  const styles: GraveStyle[] = allowReal
    ? ["japanese", "western", "garden", "frame", "real"]
    : ["japanese", "western", "garden", "frame"];
  const limit = photoLimit(premiumUnlocked);

  const addPhotos = async (files: FileList | null) => {
    if (!files?.length) return;
    const room = limit - form.photos.length;
    if (room <= 0) return;
    const selected = Array.from(files).slice(0, room);
    const compressed: string[] = [];
    for (const file of selected) {
      try {
        compressed.push(await compressImageFile(file));
      } catch {
        /* skip */
      }
    }
    if (compressed.length === 0) return;
    setForm((prev) => {
      const next = [...prev.photos];
      for (const dataUrl of compressed) {
        if (next.length >= limit) break;
        if (!next.includes(dataUrl)) next.push(dataUrl);
      }
      return { ...prev, photos: next };
    });
  };

  return (
    <form
      className="animate-fade-in space-y-5 pb-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!form.name.trim()) return;
        const style =
          form.style === "real" && !allowReal ? "japanese" : form.style;
        const savedPhotos = photosForSave(form.photos.slice(0, limit));
        onSubmit({
          name: form.name.trim(),
          nickname: form.nickname.trim() || undefined,
          kaimyo: form.kaimyo.trim() || undefined,
          relationship:
            form.relationship.trim() ||
            (form.relationshipIsOther ? otherLabel : presets[0]),
          deathDate: form.deathDate,
          birthDate:
            form.useBirth && form.birthDate ? form.birthDate : undefined,
          ...savedPhotos,
          sitePhotoBase64:
            style === "real" ? form.sitePhotoBase64 : form.sitePhotoBase64,
          anniversaries: form.anniversaries
            .filter((a) => Number(a.month) >= 1 && Number(a.day) >= 1)
            .map((a) => ({
              id: a.id,
              label: a.label.trim() || (locale === "ja" ? "記念日" : "Anniversary"),
              month: Number(a.month),
              day: Number(a.day),
              year: a.year != null ? Number(a.year) : undefined,
            })),
          style,
          milestoneMode: form.milestoneMode,
        });
      }}
    >
      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          className="flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink"
        >
          <ArrowLeft size={16} />
          {dict.backToSettings}
        </button>
      )}

      <h2 className="font-serif text-xl tracking-wider text-ink">
        {initial ? dict.formEdit : dict.formTitle}
      </h2>

      <label className="block space-y-1.5 text-sm text-ink-muted">
        <span>{dict.name}</span>
        <input
          required
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className={fieldClass}
        />
      </label>

      <label className="block space-y-1.5 text-sm text-ink-muted">
        <span>{dict.nickname}</span>
        <input
          value={form.nickname}
          onChange={(e) => setForm({ ...form, nickname: e.target.value })}
          className={fieldClass}
        />
      </label>

      <label className="block space-y-1.5 text-sm text-ink-muted">
        <span>{dict.kaimyo}</span>
        <input
          value={form.kaimyo}
          onChange={(e) => setForm({ ...form, kaimyo: e.target.value })}
          placeholder={dict.kaimyoPlaceholder}
          className={fieldClass}
        />
      </label>

      <div className="space-y-1.5 text-sm text-ink-muted">
        <span>{dict.relationship}</span>
        <div className="flex flex-wrap gap-1.5">
          {presets.map((r) => {
            const isOtherChip = r === otherLabel;
            const active = isOtherChip
              ? form.relationshipIsOther
              : !form.relationshipIsOther && form.relationship === r;
            return (
              <button
                key={r}
                type="button"
                onClick={() => {
                  if (isOtherChip) {
                    setForm({
                      ...form,
                      relationshipIsOther: true,
                      relationship: presets.includes(form.relationship)
                        ? ""
                        : form.relationship,
                    });
                  } else {
                    setForm({
                      ...form,
                      relationshipIsOther: false,
                      relationship: r,
                    });
                  }
                }}
                className={`rounded-md border px-2.5 py-1.5 text-[11px] ${
                  active
                    ? "border-accent-soft bg-bg-soft text-ink"
                    : "border-line text-ink-muted hover:bg-bg-soft"
                }`}
              >
                {r}
              </button>
            );
          })}
        </div>
        {form.relationshipIsOther && (
          <input
            value={form.relationship}
            onChange={(e) =>
              setForm({ ...form, relationship: e.target.value })
            }
            placeholder={dict.relationshipOtherPlaceholder}
            className={`${fieldClass} mt-2`}
            aria-label={dict.relationshipOther}
          />
        )}
      </div>

      <div className="space-y-1.5 text-sm text-ink-muted">
        <span>{dict.deathDate}</span>
        <DateInputs
          value={form.deathDate}
          onChange={(deathDate) => setForm({ ...form, deathDate })}
          locale={locale}
        />
      </div>

      <div>
        <label className="flex items-center gap-2 text-sm text-ink-muted">
          <input
            type="checkbox"
            checked={form.useBirth}
            onChange={(e) =>
              setForm({
                ...form,
                useBirth: e.target.checked,
                birthDate: e.target.checked
                  ? form.birthDate ?? {
                      year: form.deathDate.year - 70,
                      month: 1,
                      day: 1,
                    }
                  : null,
              })
            }
          />
          {dict.birthDate}
        </label>
        {form.useBirth && form.birthDate && (
          <div className="mt-2">
            <DateInputs
              value={form.birthDate}
              onChange={(birthDate) => setForm({ ...form, birthDate })}
              locale={locale}
            />
          </div>
        )}
      </div>

      {/* Custom anniversaries */}
      <div className="space-y-2 text-sm text-ink-muted">
        <span>{dict.anniversaries}</span>
        <p className="text-xs text-ink-faint">{dict.anniversariesHint}</p>
        {form.anniversaries.map((a, idx) => (
          <div
            key={a.id}
            className="space-y-2 rounded-xl border border-line p-3"
          >
            <input
              value={a.label}
              onChange={(e) => {
                const next = [...form.anniversaries];
                next[idx] = { ...a, label: e.target.value };
                setForm({ ...form, anniversaries: next });
              }}
              placeholder={dict.anniversaryLabelPlaceholder}
              className={fieldClass}
              aria-label={dict.anniversaryLabel}
            />
            <div className="flex items-end gap-2">
              <div className="flex flex-1 gap-2">
                <NumberField
                  label={dict.month}
                  value={a.month}
                  onChange={(month) => {
                    const next = [...form.anniversaries];
                    next[idx] = { ...a, month };
                    setForm({ ...form, anniversaries: next });
                  }}
                  min={1}
                  max={12}
                />
                <NumberField
                  label={dict.day}
                  value={a.day}
                  onChange={(day) => {
                    const next = [...form.anniversaries];
                    next[idx] = { ...a, day };
                    setForm({ ...form, anniversaries: next });
                  }}
                  min={1}
                  max={31}
                />
              </div>
              <button
                type="button"
                className="mb-0.5 rounded-md border border-line px-3 py-2 text-xs text-ink-faint"
                onClick={() =>
                  setForm({
                    ...form,
                    anniversaries: form.anniversaries.filter(
                      (_, i) => i !== idx
                    ),
                  })
                }
              >
                {dict.anniversaryRemove}
              </button>
            </div>
          </div>
        ))}
        <button
          type="button"
          className="rounded-md border border-dashed border-line px-4 py-2 text-xs text-ink-muted hover:bg-bg-soft"
          onClick={() =>
            setForm({
              ...form,
              anniversaries: [
                ...form.anniversaries,
                {
                  id: uid("anni"),
                  label: "",
                  month: form.deathDate.month,
                  day: form.deathDate.day,
                },
              ],
            })
          }
        >
          + {dict.anniversaryAdd}
        </button>
      </div>

      <div className="space-y-1.5 text-sm text-ink-muted">
        <span>{dict.photo}</span>
        <p className="text-xs text-ink-faint">{dict.photoHint}</p>
        <p className="text-xs text-ink-faint">
          {fill(dict.photosLimit, { n: limit })}
          {!premiumUnlocked && ` — ${dict.photosPremiumHint}`}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {form.photos.map((src, i) => (
            <div key={`${i}-${src.slice(0, 24)}`} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt=""
                className="h-20 w-20 rounded-lg object-cover"
              />
              <button
                type="button"
                aria-label={dict.photosRemove}
                className="absolute -right-1.5 -top-1.5 rounded-md bg-ink p-0.5 text-paper"
                onClick={() =>
                  setForm({
                    ...form,
                    photos: form.photos.filter((_, idx) => idx !== i),
                  })
                }
              >
                <X size={12} />
              </button>
            </div>
          ))}
          {form.photos.length < limit && (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex h-20 w-20 items-center justify-center rounded-lg border border-dashed border-line text-xs text-ink-muted hover:bg-bg-soft"
            >
              + {dict.photosAdd}
            </button>
          )}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple={limit > 1}
          className="hidden"
          onChange={(e) => {
            void addPhotos(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      <div className="space-y-1.5 text-sm text-ink-muted">
        <span>{dict.style}</span>
        <div className="grid grid-cols-2 gap-2">
          {styles.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setForm({ ...form, style: s })}
              className={`rounded-xl px-3 py-2.5 text-left text-sm ${
                form.style === s
                  ? "bg-bg-soft ring-1 ring-accent-soft"
                  : "border border-line"
              }`}
            >
              {dict.styles[s]}
            </button>
          ))}
        </div>
        {!allowReal && (
          <p className="text-xs text-ink-faint">{dict.sitePhotoPremium}</p>
        )}
        {form.style === "real" && allowReal && (
          <div className="mt-3 space-y-2">
            <p className="text-xs text-ink-faint">{dict.sitePhotoHint}</p>
            <button
              type="button"
              onClick={() => siteRef.current?.click()}
              className="rounded-xl border border-dashed border-line px-4 py-3 text-sm text-ink-muted hover:bg-bg-soft"
            >
              {form.sitePhotoBase64 ? "✓" : "+"} {dict.sitePhoto}
            </button>
            <input
              ref={siteRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                try {
                  const dataUrl = await compressImageFile(file, 1400, 0.78);
                  setForm({ ...form, sitePhotoBase64: dataUrl });
                } catch {
                  /* ignore */
                }
                e.target.value = "";
              }}
            />
            {form.sitePhotoBase64 && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={form.sitePhotoBase64}
                alt=""
                className="mt-2 h-28 w-full rounded-xl object-cover"
              />
            )}
          </div>
        )}
      </div>

      <div className="space-y-1.5 text-sm text-ink-muted">
        <span>{dict.milestoneMode}</span>
        <div className="grid gap-2">
          {(["japanese", "simple"] as MilestoneMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setForm({ ...form, milestoneMode: m })}
              className={`rounded-xl px-3 py-2.5 text-left text-sm ${
                form.milestoneMode === m
                  ? "bg-bg-soft ring-1 ring-accent-soft"
                  : "border border-line"
              }`}
            >
              {dict.milestoneModes[m]}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="tap-target flex-1 rounded-md border border-line py-3 text-sm text-ink-muted"
          >
            {dict.backToSettings}
          </button>
        )}
        <button
          type="submit"
          className="tap-target flex-1 rounded-md bg-accent py-3 text-sm text-paper"
        >
          {dict.save}
        </button>
      </div>
    </form>
  );
}

function DateInputs({
  value,
  onChange,
  locale,
}: {
  value: DateParts;
  onChange: (v: DateParts) => void;
  locale: Locale;
}) {
  const dict = t(locale);
  return (
    <div className="flex gap-2">
      <NumberField
        label={dict.year}
        value={value.year}
        onChange={(year) => onChange({ ...value, year })}
        min={1900}
        max={2100}
      />
      <NumberField
        label={dict.month}
        value={value.month}
        onChange={(month) => onChange({ ...value, month })}
        min={1}
        max={12}
      />
      <NumberField
        label={dict.day}
        value={value.day}
        onChange={(day) => onChange({ ...value, day })}
        min={1}
        max={31}
      />
    </div>
  );
}

function NumberField({
  label,
  value,
  onChange,
  min,
  max,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min: number;
  max: number;
}) {
  return (
    <div className="flex-1">
      <span className="mb-1 block text-[10px] text-ink-faint">{label}</span>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        onChange={(e) => onChange(Number(e.target.value))}
        className={fieldClass}
      />
    </div>
  );
}
