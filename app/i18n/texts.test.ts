// Every surface's words in both languages (docs/i18n-plan.md, 7): the compiler holds the keys and the signatures; this holds the rest.
// A dictionary is any export shaped `{ en: {...}, fr: {...} }` in a file named `text.ts` or `*-text.ts`, or app/i18n/common.ts.

import { DRAWN } from "./drawn";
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
const SAME = new Set(["Source", "Contact", "Terminal", "Web", "Addons", "OK", "Application", "Message", "Bitmap", "Commit", "Date"]);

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

type Say = (...args: unknown[]) => string;
const functions = (words: Words) => Object.entries(words).filter((entry): entry is [string, Say] => typeof entry[1] === "function");

test.each(dictionaries)("$name: every value the English says, the French says too", ({ en, fr }) => {
  for (const [key, english] of functions(en)) {
    const french = fr[key] as Say;
    for (let at = 0; at < english.length; at++) {
      // The other values a number, this one a word no message says: a French that drops it (`Infos` for `Hundo Info`) fails.
      const words = Array.from({ length: english.length }, (_, index) => (index === at ? `Qzx${index}` : 2));
      if (english(...words).includes(`Qzx${at}`)) expect(french(...words), `${key}, value ${at + 1}`).toContain(`Qzx${at}`);
      // This one a number no message says, its digits found whatever the groups (`7,349`, `7 349`): a French that drops a count fails.
      const numbers = Array.from({ length: english.length }, (_, index) => (index === at ? 7349 : 2));
      const digits = (text: string) => text.replace(/\D/g, "");
      if (digits(english(...numbers)).includes("7349")) expect(digits(french(...numbers)), `${key}, number ${at + 1}`).toContain("7349");
    }
  }
});

// French nouns the same in both numbers, so a French plural of theirs reads 1 as it reads 2 (`terminé, 1 pas`, `terminé, 2 pas`).
const INVARIABLE = new Set(["halted", "stopped"]);

test.each(dictionaries)("$name: a plural's French counts 0 and 1 as singular, and 2 as plural", ({ en, fr }) => {
  // A count's words with the count taken out: `1 item` and `2 items` differ, `1 of x` and `2 of x` don't.
  const without = (say: Say, count: number) => say(count, "x", "y").replace(String(count), "#");
  for (const [key, english] of functions(en)) {
    if (without(english, 1) === without(english, 2)) continue;
    const french = fr[key] as Say;
    expect(without(french, 0), `${key}: 0 as 1`).toBe(without(french, 1));
    if (!INVARIABLE.has(key)) expect(without(french, 1), `${key}: 1 apart from 2`).not.toBe(without(french, 2));
  }
});

test.each(dictionaries)("$name: every message is drawn in VT323", ({ en, fr }) => {
  for (const words of [en, fr]) for (const [key, message] of Object.entries(words)) expect(say(message), key).toMatch(DRAWN);
});
