// Every surface's words in both languages (docs/i18n-plan.md, 7): the compiler holds the keys and the signatures; this holds the rest.
// A dictionary is any export shaped `{ en: {...}, fr: {...} }` in a file named `text.ts` or `*-text.ts`, or app/i18n/common.ts.

import type { Message } from "./text";

const MODULES = import.meta.glob<Record<string, unknown>>(["../**/text.ts", "../**/*-text.ts", "./common.ts"], { eager: true });

type Words = Record<string, Message>;
const dictionaries = Object.entries(MODULES).flatMap(([file, exports]) =>
  Object.entries(exports)
    .filter(([, value]) => {
      const each = value as { en?: unknown; fr?: unknown } | null;
      return typeof each === "object" && each !== null && typeof each.en === "object" && typeof each.fr === "object";
    })
    .map(([name, value]) => ({ name: `${file}:${name}`, en: (value as { en: Words }).en, fr: (value as { fr: Words }).fr })),
);

// A message's words, with sample values for a message that takes some.
const say = (message: Message): string => (typeof message === "string" ? message : (message as (...args: unknown[]) => string)(2, "x", "y"));

// Words French says as English does: listed, so a line pasted in English and left there fails.
const SAME = new Set(["Source", "Contact", "Terminal", "Web", "Addons", "OK", "Application", "Message"]);

// What VT323 draws (its latin file's character map, read 30 Nov 2026): printable ASCII, Latin-1, Œ œ, quotes, dashes, the ellipsis
// and €. It has no U+202F, the narrow no-break space.
const DRAWN = /^[ -~\u00a0-\u00ff\u0152\u0153\u2013\u2014\u2018\u2019\u201c\u201d\u2026\u20ac]*$/;

test("there are dictionaries to check", () => {
  expect(dictionaries.map((each) => each.name)).toEqual(expect.arrayContaining([expect.stringContaining("common.ts:commonText"), expect.stringContaining("screen-text.ts:screenText")]));
});

test.each(dictionaries)("$name: every message says something in each language, and the French isn't the English left there", ({ en, fr }) => {
  expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort());
  for (const key of Object.keys(en)) {
    // The compiler lets a function take fewer arguments than its type: a French plural that drops its count would build.
    if (typeof en[key] === "function") expect((fr[key] as (...args: never[]) => string).length, key).toBe((en[key] as (...args: never[]) => string).length);
    const english = say(en[key]);
    const french = say(fr[key]);
    expect(english.trim(), key).not.toBe("");
    expect(french.trim(), key).not.toBe("");
    if (!SAME.has(english)) expect(french, key).not.toBe(english);
  }
});

test.each(dictionaries)("$name: every message is drawn in VT323", ({ en, fr }) => {
  for (const words of [en, fr]) for (const [key, message] of Object.entries(words)) expect(say(message), key).toMatch(DRAWN);
});
