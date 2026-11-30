// The site's two languages and how a page gets one (docs/i18n-plan.md, 1). Every page has one address; Vercel's edge serves it in the
// visitor's language (vercel.json's routes: the `jc-lang` cookie, else the browser's first language, else English), from the English
// prerender or the French one the build writes under `_fr/` (scripts/french.ts). The root loader reads the language from the request,
// which only the build sends (with the cookie, for the French pass), so the HTML's hydration data carries it to the client. After
// hydration the switch can change it: `setLocale` writes the cookie, for the next load, and the store, for this one.

import { createContext, useContext } from "react";
import { create } from "zustand";

export const LOCALES = ["en", "fr"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

/** The cookie the switch writes and the edge reads. The CNIL exempts it from consent: it holds a language the visitor chose. */
export const LOCALE_COOKIE = "jc-lang";

/** How long the cookie lasts: a year, in seconds (the mentions' storage line says so). */
export const LOCALE_COOKIE_MAX_AGE = 365 * 24 * 60 * 60;

export const isLocale = (value: unknown): value is Locale => LOCALES.includes(value as Locale);

/** The language a `Cookie` header names, or `null` when it names none (or one the site doesn't have). */
export function cookieLocale(cookieHeader: string | null | undefined): Locale | null {
  for (const part of (cookieHeader ?? "").split(";")) {
    const [name, value] = part.trim().split("=");
    if (name === LOCALE_COOKIE && isLocale(value)) return value;
  }
  return null;
}

/** The language a request is rendered in: its cookie's. The build's French pass sends the cookie; React Router's own pass sends none. */
export const requestLocale = (request: Request): Locale => cookieLocale(request.headers.get("Cookie")) ?? DEFAULT_LOCALE;

/**
 * The cookie that remembers a choice: the whole site, a year, sent on the site's own navigations, and over HTTPS only where the page is
 * (a browser refuses a `Secure` cookie from a plain-HTTP page, such as `pnpm preview` opened from a phone on the LAN).
 */
export const localeCookie = (locale: Locale, secure = true) =>
  `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax${secure ? "; Secure" : ""}`;

/** The language the visitor picked with the switch in this load, or `null` before they do: the page's own language holds until then. */
export const useLocaleChoice = create<{ chosen: Locale | null }>()(() => ({ chosen: null }));

/** The switch: remembers the choice for the next load (the cookie) and redraws this one in it (the store; the root follows it). */
export function setLocale(locale: Locale): void {
  document.cookie = localeCookie(locale, location.protocol === "https:");
  useLocaleChoice.setState({ chosen: locale });
}

/**
 * The page's language outside React, for a client loader: the switch's choice, else the one the page was served in (the root sets
 * `<html lang>` from it).
 */
export function currentLocale(): Locale {
  const chosen = useLocaleChoice.getState().chosen;
  if (chosen) return chosen;
  const lang = typeof document === "undefined" ? null : document.documentElement.lang;
  return isLocale(lang) ? lang : DEFAULT_LOCALE;
}

/** The language everything under the root draws in. The root provides it; a story or a test without one draws in English. */
export const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

export const useLocale = (): Locale => useContext(LocaleContext);

/** What a route's `meta` is given about the matched routes: the root's loader data holds the page's language. */
type MetaMatchLike = { id: string; loaderData?: unknown } | undefined;

/** The language a route's `meta` describes the page in: the switch's choice, else the one the root loader gave the page. */
export function metaLocale(matches: readonly MetaMatchLike[]): Locale {
  const chosen = useLocaleChoice.getState().chosen;
  if (chosen) return chosen;
  const data = matches.find((match) => match?.id === "root")?.loaderData as { locale?: unknown } | undefined;
  return isLocale(data?.locale) ? data.locale : DEFAULT_LOCALE;
}
