import { DEFAULT_LOCALE, isLocale, type Locale } from "../i18n/locale";

/**
 * The language a story is drawn in, from Storybook's globals (`.storybook/preview.tsx`; the `stories:fr` project draws every story in
 * French), so a play function looks for the words the story shows.
 */
export const storyLocale = (globals: Record<string, unknown>): Locale => (isLocale(globals.locale) ? globals.locale : DEFAULT_LOCALE);
