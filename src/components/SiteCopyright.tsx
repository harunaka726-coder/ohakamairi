import { COPYRIGHT } from "@/lib/legal";

/** Small copyright line for the bottom of every screen. */
export function SiteCopyright({ className = "" }: { className?: string }) {
  return (
    <p
      className={`pb-2 text-center font-sans text-[10px] tracking-wide text-ink-faint ${className}`}
    >
      {COPYRIGHT}
    </p>
  );
}
