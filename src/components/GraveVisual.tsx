import type { GraveProfile } from "@/lib/types";

function PhotoFrame({
  src,
  altClass,
  fading,
  onTap,
  canCycle,
}: {
  src: string;
  altClass: string;
  fading?: boolean;
  onTap?: () => void;
  canCycle?: boolean;
}) {
  const img = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      className={`${altClass} photo-crossfade ${fading ? "opacity-0" : "opacity-100"}`}
      draggable={false}
    />
  );

  if (!canCycle || !onTap) return img;

  const fill = altClass.includes("h-full");
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onTap();
      }}
      className={`touch-manipulation ${fill ? "absolute inset-0 block h-full w-full" : "block"}`}
      aria-label="next photo"
    >
      {img}
    </button>
  );
}

export function GraveVisual({
  grave,
  photo,
  kaimyo,
  fullBleed = false,
  photoFading = false,
  onPhotoTap,
  canCyclePhoto = false,
}: {
  grave: GraveProfile;
  photo?: string;
  kaimyo?: string;
  fullBleed?: boolean;
  photoFading?: boolean;
  onPhotoTap?: () => void;
  canCyclePhoto?: boolean;
}) {
  if (grave.style === "real" || fullBleed) {
    const site = photo;
    return (
      <div className="relative h-full w-full">
        {site ? (
          <PhotoFrame
            src={site}
            altClass="h-full w-full object-cover"
            fading={photoFading}
            onTap={onPhotoTap}
            canCycle={canCyclePhoto}
          />
        ) : (
          <div className="flex h-full min-h-[70dvh] w-full items-center justify-center bg-bg-soft font-serif text-base tracking-wider text-ink-faint">
            {grave.name}
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 to-transparent px-4 pb-16 pt-20 text-center">
          <p className="font-serif text-lg tracking-wider text-paper">
            {grave.nickname || grave.name}
          </p>
          {kaimyo && (
            <p className="mt-1 font-serif text-sm tracking-wider text-paper/75">
              {kaimyo}
            </p>
          )}
        </div>
      </div>
    );
  }

  if (grave.style === "frame") {
    return (
      <div className="relative flex flex-col items-center">
        <div className="rounded-md border-[10px] border-[#cfc3b0] bg-paper p-2">
          {photo ? (
            <PhotoFrame
              src={photo}
              altClass="h-64 w-52 rounded-sm object-cover sm:h-72 sm:w-56"
              fading={photoFading}
              onTap={onPhotoTap}
              canCycle={canCyclePhoto}
            />
          ) : (
            <div className="flex h-64 w-52 items-center justify-center bg-bg-soft font-serif text-base text-ink-faint sm:h-72 sm:w-56">
              <span>{grave.name}</span>
            </div>
          )}
        </div>
        {kaimyo && (
          <p className="mt-3 font-serif text-sm tracking-wider text-ink-muted">
            {kaimyo}
          </p>
        )}
      </div>
    );
  }

  if (grave.style === "garden") {
    return (
      <div className="relative flex flex-col items-center gap-3">
        {photo && (
          <PhotoFrame
            src={photo}
            altClass="h-28 w-28 rounded-md border border-line object-cover"
            fading={photoFading}
            onTap={onPhotoTap}
            canCycle={canCyclePhoto}
          />
        )}
        <div className="h-3 w-44 rounded-sm bg-[#b7a789]/80" />
        <div className="relative flex h-36 w-56 items-end justify-center rounded-t-[40%] bg-[#d2c4a8]">
          <div className="mb-4 h-10 w-36 rounded-sm bg-[#a89474]" />
        </div>
        <p className="font-serif text-base tracking-widest text-ink-muted">
          {grave.name}
        </p>
        {kaimyo && (
          <p className="font-serif text-sm tracking-wider text-ink-faint">
            {kaimyo}
          </p>
        )}
      </div>
    );
  }

  if (grave.style === "western") {
    return (
      <div className="relative flex flex-col items-center">
        <div className="flex h-60 w-40 flex-col items-center rounded-t-md bg-gradient-to-b from-stone to-stone-dark pt-8">
          {photo ? (
            <PhotoFrame
              src={photo}
              altClass="mb-3 h-24 w-24 rounded-md border border-white/40 object-cover"
              fading={photoFading}
              onTap={onPhotoTap}
              canCycle={canCyclePhoto}
            />
          ) : (
            <div className="mb-3 h-2 w-12 rounded-sm bg-white/30" />
          )}
          <p className="px-3 text-center font-serif text-sm leading-snug tracking-wide text-paper/90">
            {grave.name}
          </p>
          {kaimyo && (
            <p className="mt-1 px-2 text-center font-serif text-xs tracking-wide text-paper/70">
              {kaimyo}
            </p>
          )}
        </div>
        <div className="h-5 w-48 rounded-sm bg-stone-dark/80" />
      </div>
    );
  }

  return (
    <div className="relative flex flex-col items-center">
      <div className="flex h-64 w-32 flex-col items-center justify-start bg-gradient-to-b from-[#e8e4dc] to-[#cfc8bc] pt-5">
        <div className="mb-3 h-1.5 w-14 bg-ink/20" />
        {photo ? (
          <PhotoFrame
            src={photo}
            altClass="mb-3 h-28 w-24 rounded-sm object-cover"
            fading={photoFading}
            onTap={onPhotoTap}
            canCycle={canCyclePhoto}
          />
        ) : null}
        <p
          className="writing-vertical px-1 text-center font-serif text-base tracking-[0.35em] text-ink/80"
          style={{ writingMode: "vertical-rl" }}
        >
          {kaimyo || grave.name}
        </p>
        {kaimyo && (
          <p className="mt-2 font-sans text-xs text-ink/50">{grave.name}</p>
        )}
      </div>
      <div className="h-4 w-44 bg-[#b5aa9a]" />
      <div className="h-6 w-52 bg-[#9e9282]" />
    </div>
  );
}
