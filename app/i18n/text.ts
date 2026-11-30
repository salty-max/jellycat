// A surface's words in both languages, beside its code (docs/i18n-plan.md, 2): `const en = {…}` and a French with the same keys and the
// same signatures, which the compiler holds (a missing or extra key, or a message taking other arguments, doesn't build). A message
// with values is a function; each language writes its own plurals.

import { useLocale, type Locale } from "./locale";

/** A message: words, or words made from values. */
export type Message = string | ((...args: never[]) => string);

/**
 * The same messages in another language: the same keys, each a string where the English is one and a function taking the same
 * arguments where the English is a function.
 */
export type Text<T extends Record<string, Message>> = {
  readonly [K in keyof T]: T[K] extends (...args: infer A) => string ? (...args: A) => string : string;
};

/** A surface's words, one set per language. */
export type Texts<T extends Record<string, Message>> = Readonly<Record<Locale, Text<T>>>;

/** Pairs the English with its French: `export const desktopText = texts({ … }, { … })`. */
export function texts<T extends Record<string, Message>>(en: T, fr: Text<T>): Texts<T> {
  return { en: en as unknown as Text<T>, fr };
}

/** The words in the page's language. */
export function useText<T extends Record<string, Message>>(words: Texts<T>): Text<T> {
  return words[useLocale()];
}
