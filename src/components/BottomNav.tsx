"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Flower2, Footprints, Settings } from "lucide-react";
import { t } from "@/i18n";
import type { Locale } from "@/lib/types";

export function BottomNav({
  locale,
  activeTab,
  onTab,
}: {
  locale: Locale;
  /** When used inside AppShell (SPA tabs) */
  activeTab?: "garden" | "log" | "settings";
  onTab?: (tab: "garden" | "log" | "settings") => void;
}) {
  const dict = t(locale);
  const pathname = usePathname();
  const onHelp = pathname?.startsWith("/help");

  const go = (tab: "garden" | "log" | "settings") => {
    if (onTab) {
      onTab(tab);
      return;
    }
    window.location.href = tab === "garden" ? "/" : `/?tab=${tab}`;
  };

  return (
    <nav className="safe-bottom fixed bottom-0 left-0 right-0 z-40 border-t border-line bg-paper/95">
      <div className="mx-auto flex max-w-md justify-around px-2 py-1 sm:max-w-lg">
        <NavBtn
          active={!onHelp && activeTab === "garden"}
          label={dict.navGarden}
          onClick={() => go("garden")}
          icon={<Flower2 size={18} strokeWidth={1.5} />}
        />
        <NavBtn
          active={!onHelp && activeTab === "log"}
          label={dict.navLog}
          onClick={() => go("log")}
          icon={<Footprints size={18} strokeWidth={1.5} />}
        />
        <NavBtn
          active={!onHelp && activeTab === "settings"}
          label={dict.navSettings}
          onClick={() => go("settings")}
          icon={<Settings size={18} strokeWidth={1.5} />}
        />
      </div>
    </nav>
  );
}

function NavBtn({
  active,
  label,
  onClick,
  icon,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
  icon: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`tap-target flex flex-1 flex-col items-center justify-center gap-1 py-2 font-sans text-xs transition ${
        active ? "text-accent" : "text-ink-faint"
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

/** Subtle ? link used on garden / log */
export function HelpQuestionLink({
  locale,
  className = "",
}: {
  locale: Locale;
  className?: string;
}) {
  const dict = t(locale);
  return (
    <Link
      href="/help"
      className={`tap-target inline-flex items-center justify-center rounded-md border border-line/80 px-2 font-serif text-sm text-ink-faint transition hover:border-accent hover:text-ink ${className}`}
      aria-label={dict.helpAria}
      title={dict.helpAria}
    >
      ?
    </Link>
  );
}
