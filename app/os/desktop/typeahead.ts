import { useRef } from "react";
import type { Locale } from "../../i18n/locale";

// Type-to-select, as a list box does it (WAI-ARIA's listbox pattern): on the desktop's icons and in a folder's items, letters typed in a
// run (each within a second of the last) select and focus the first name, from the focused one on, that starts with them, in the
// page's language, case and accents aside. The same letter again steps to the next name starting with it. A run starts with a letter
// or a digit; inside one, a space or a mark counts too (`Jelly HD`, `Lisez-moi`), so a lone `?` or `/` stays free for a job of its own.
// Never with Ctrl, Cmd or Alt (a shortcut); the arrows, Enter, Home, End and Shift with the arrows are no letters and keep their jobs.
// It lives on the items themselves, so a text field's keys never reach it.

/** How long a pause ends a run. */
export const RUN_MS = 1000;

type Key = { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean };

/** The character a key types into a run, or null when it is no part of one: a letter or a digit starts one, any character goes on with it. */
export function typedChar({ key, ctrlKey, metaKey, altKey }: Key, inRun: boolean): string | null {
  if (ctrlKey || metaKey || altKey || [...key].length !== 1) return null;
  if (!inRun && !/[\p{L}\p{N}]/u.test(key)) return null;
  return key;
}

const startsWith = (name: string, typed: string, locale: Locale) => name.slice(0, typed.length).localeCompare(typed, locale, { sensitivity: "base" }) === 0;

/**
 * Where a run lands among `names` (in their order, `from` the focused one's index): the first that starts with `typed` from the focused
 * one on, round to the start; a run of one letter, or of the same letter again, starts after the focused one, so it steps through the
 * names that start with it. -1 when none does.
 */
export function findTyped(names: readonly string[], from: number, typed: string, locale: Locale): number {
  const chars = [...typed];
  const same = chars.every((char) => char.localeCompare(chars[0], locale, { sensitivity: "base" }) === 0);
  const search = same ? chars[0] : typed;
  const start = same ? from + 1 : from;
  for (let step = 0; step < names.length; step++) {
    const index = (((start + step) % names.length) + names.length) % names.length;
    if (startsWith(names[index], search, locale)) return index;
  }
  return -1;
}

export type Run = { typed: string; at: number };

/** Keys pressed with a letter, which leave a run going (Shift for a capital). */
const MODIFIERS = new Set(["Shift", "Control", "Alt", "Meta", "CapsLock", "AltGraph"]);

/**
 * A key on an item: the run after it, and where it lands (null for no letter, -1 for no name). Another key (an arrow, Home, Enter)
 * ends the run, so letters typed after it start a new one; a modifier leaves it as it is.
 */
export function typeKey(run: Run, event: Key & { timeStamp: number }, names: readonly string[], from: number, locale: Locale): { run: Run; found: number | null } {
  const live = run.typed !== "" && event.timeStamp - run.at <= RUN_MS;
  const char = typedChar(event, live);
  if (char === null) return { run: MODIFIERS.has(event.key) ? run : { typed: "", at: 0 }, found: null };
  const typed = (live ? run.typed : "") + char;
  return { run: { typed, at: event.timeStamp }, found: findTyped(names, from, typed, locale) };
}

/** The run's state for one list: call it with each key on an item; it says where to go, or null to leave the key to the others. */
export function useTypeahead(locale: Locale) {
  const run = useRef<Run>({ typed: "", at: 0 });
  return (event: Key & { timeStamp: number; preventDefault: () => void }, names: readonly string[], from: number): number | null => {
    const next = typeKey(run.current, event, names, from, locale);
    run.current = next.run;
    if (next.found !== null) event.preventDefault();
    return next.found;
  };
}
