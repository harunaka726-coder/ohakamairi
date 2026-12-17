"use client";

export function FeedbackToast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      className="pointer-events-none fixed left-1/2 top-16 z-50 -translate-x-1/2 animate-fade-in border border-line bg-paper px-5 py-2.5 font-serif text-sm tracking-wider text-ink"
      role="status"
    >
      {message}
    </div>
  );
}
