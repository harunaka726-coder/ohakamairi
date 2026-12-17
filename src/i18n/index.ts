import { en } from "./en";
import { ja, type Dictionary } from "./ja";
import type { Locale } from "@/lib/types";

const dicts: Record<Locale, Dictionary> = { ja, en };

export function t(locale: Locale): Dictionary {
  return dicts[locale] ?? ja;
}

export function fill(template: string, vars: Record<string, string | number>): string {
  return Object.entries(vars).reduce(
    (s, [k, v]) => s.replace(new RegExp(`\\{${k}\\}`, "g"), String(v)),
    template
  );
}

export type { Dictionary };
export { ja, en };
