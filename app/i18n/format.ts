// Dates and numbers in each language (docs/i18n-plan.md, 6). The English keeps what the shell has always printed; the French is what
// GNU `date` prints under fr_FR. VT323 has no U+202F (the narrow no-break space Intl puts in French numbers), so it becomes U+00A0.

import type { Locale } from "./locale";

const NARROW_NO_BREAK = /\u202f/g;

/** A number with its groups: `5,000`, `5 000` (a no-break space). */
export function formatNumber(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === "fr" ? "fr-FR" : "en-US").format(value).replace(NARROW_NO_BREAK, "\u00a0");
}

function frenchParts(date: Date, withSeconds: boolean): Record<string, string> {
  const parts = new Intl.DateTimeFormat("fr-FR", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: withSeconds ? "2-digit" : undefined,
    hourCycle: "h23",
  }).formatToParts(date);
  const named = Object.fromEntries(parts.map((part) => [part.type, part.value.replace(NARROW_NO_BREAK, "\u00a0")]));
  // GNU's fr_FR writes April whole (`avril`), where Intl's French cuts it (`avr.`); its other months are the same as Intl's.
  return { ...named, month: named.month === "avr." ? "avril" : named.month! };
}

/** `date`'s line and the boot's Clock: `Mon Nov 30 2026 00:34:55`, `lun. 30 nov. 2026 00:34:55`. */
export function formatDate(date: Date, locale: Locale): string {
  if (locale === "en") return date.toString().slice(0, 24);
  const p = frenchParts(date, true);
  return `${p.weekday} ${p.day} ${p.month} ${p.year} ${p.hour}:${p.minute}:${p.second}`;
}

/** The login's last login, to the minute: `Mon Nov 30 2026 00:34`, `lun. 30 nov. 2026 00:34`. */
export function formatLogin(date: Date, locale: Locale): string {
  if (locale === "en") return `${date.toString().slice(0, 16)}${date.toTimeString().slice(0, 5)}`;
  const p = frenchParts(date, false);
  return `${p.weekday} ${p.day} ${p.month} ${p.year} ${p.hour}:${p.minute}`;
}

/** Names sorted for display, in the language's order. */
export const compareNames = (locale: Locale) => (a: string, b: string) => a.localeCompare(b, locale);
