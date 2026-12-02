import type { BrowserContext, Page } from "@playwright/test";
import { readdirSync, readFileSync } from "node:fs";
import { legalNotice } from "../app/core/legal";
import { pagesFor } from "../app/core/pages";
import { PRIVACY_NOTICE, PRIVACY_NOTICE_FR } from "../app/core/privacy";
import { FOLDERS, PROJECTS, projectIn } from "../app/core/projects";
import { help, shellText } from "../app/core/shell-text";
import { contactFile, plainText, studioReadme, type TextFile } from "../app/core/studio";
import { commonText, folderName, KINDS, kindName, LANGUAGE_NAMES } from "../app/i18n/common";
import type { Message } from "../app/i18n/text";
import { bitmapText } from "../app/os/bitmap/text";
import { bootText } from "../app/os/boot/text";
import { contactText } from "../app/os/contact/text";
import { controlsText } from "../app/os/controls/text";
import { desktopText } from "../app/os/desktop/text";
import { gameText } from "../app/os/game/text";
import { labText } from "../app/os/lab/text";
import { phoneText, studioLead } from "../app/os/phone/text";
import { screenText } from "../app/os/screen-text";
import { shellUiText } from "../app/os/shell/text";
import { viewerText } from "../app/os/viewer/text";

// Every word the site says, in each language, for the no-mixing walks (docs/i18n-plan.md, "One language per page"): the dictionaries
// of every surface, the projects' kinds and folders, and the prose (the projects' descriptions and alts, the studio's files, the privacy
// notice and the legal notice, the pages' descriptions, the 19 READMEs). `leftovers` says what a page shows of the other language, and
// which element carries a `lang` but the switch's (each language named in its own words) and gero's own output, marked English.

export type Locale = "en" | "fr";
export const OTHER: Record<Locale, Locale> = { en: "fr", fr: "en" };

export const setLanguage = (context: BrowserContext, locale: Locale) => context.addCookies([{ name: "jc-lang", value: locale, domain: "127.0.0.1", path: "/" }]);

/** Every dictionary: e2e/i18n-sweep.spec.ts holds this list to every `text.ts` and `*-text.ts` in app/. */
export const DICTIONARIES = { commonText, shellText, bitmapText, bootText, contactText, controlsText, desktopText, gameText, labText, phoneText, screenText, shellUiText, viewerText } as unknown as Record<
  string,
  Record<Locale, Record<string, Message>>
>;

/** A message's values that are numbers, by their names in the dictionaries (`count`, the viewer's `of`, Bitmap's `x` and `y`…): each is matched as one. */
const NUMBERS = new Set(["count", "of", "steps", "kilobytes", "status", "reason", "value", "files", "directories", "total", "x", "y"]);

/**
 * Each value's sample, twice: a number once 1 and once 777 for the first, so a plural that writes its singular apart is caught both
 * ways; a name once with a consonant first and once with a vowel, so French's `de Hundo` and `d'addon-kit` are both caught.
 */
const SAMPLES: { numbers: number[]; names: string[] }[] = [
  { numbers: [1, 52, 63, 84], names: ["Qzxa", "Qzxb", "Qzxc", "Qzxd"] },
  { numbers: [777, 852, 963, 984], names: ["Ezxa", "Ezxb", "Ezxc", "Ezxd"] },
];

/** A function's parameters' names, as its source has them. */
const parameters = (fn: (...args: never[]) => string) =>
  String(fn)
    .slice(0, String(fn).indexOf("=>"))
    .replace(/[()\s]/g, "")
    .split(",")
    .filter(Boolean);

/**
 * A message as the page shows it, its spaces as one as a line of the page's is (`flat`): a string as it is, a message with values as a
 * pattern, a number as digits and any other value as any text (`1 of 3`, not `World of Warcraft`). A message that says nothing but its
 * values and punctuation (`19: …`, `42%`) would match any line: the unit tests hold those.
 */
function shapes(message: Message): (string | RegExp)[] {
  if (typeof message === "string") return [flat(message)];
  const say = message as (...args: unknown[]) => string;
  const names = parameters(message);
  return SAMPLES.flatMap((sample) => {
    const values = names.map((name, index) => (NUMBERS.has(name) ? sample.numbers[index]! : sample.names[index]!));
    const words = flat(say(...values));
    if (!/\p{L}/u.test(values.reduce<string>((text, value) => text.replaceAll(String(value), ""), words))) return [];
    const pattern = names.reduce(
      (text, name, index) => text.replaceAll(String(values[index]), NUMBERS.has(name) ? "([\\d\\s,.]+)" : "(.+?)"),
      words.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
    );
    return [new RegExp(`^${pattern}$`)];
  });
}

/** Spaces as one, the no-break space included: the page's text and the files' compare whatever spacing draws them. */
const flat = (text: string) => text.replace(/\s+/g, " ").trim();

/** A README-subset file's lines as a page shows their words: a heading's, a paragraph's, each list item's, its marks dropped. */
function markdownLines(file: string): string[] {
  return readFileSync(new URL(file, import.meta.url), "utf8")
    .split("\n")
    .filter((line) => line.trim())
    .map((line) =>
      line
        .replace(/^(# |## |- )/, "")
        .replace(/`([^`]*)`/g, "$1")
        .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1"),
    );
}

const README_SLUGS = readdirSync(new URL("../app/content/readme/", import.meta.url))
  .filter((name) => name.endsWith(".md"))
  .map((name) => name.slice(0, -".md".length));

/** A text file's lines, and each stretch of words in them (a notice's sentences are spans of one line). */
const fileWords = (file: TextFile) => [...plainText(file).split("\n"), ...file.flat().flatMap((span) => (typeof span === "string" ? [span] : []))];

/** The short words of a language: matched against a whole line of the page's text, or a whole label. */
function words(locale: Locale): (string | RegExp)[] {
  const messages = Object.values(DICTIONARIES).flatMap((dictionary) =>
    Object.keys(dictionary.en).flatMap((key) => {
      const here = dictionary[locale][key]!;
      const there = dictionary[OTHER[locale]][key]!;
      return typeof here === "string" && here === there ? [] : shapes(here);
    }),
  );
  return [...messages, ...[...help(locale), ...KINDS.map((kind) => kindName(kind, locale)), ...FOLDERS.map((folder) => folderName(folder, locale))].map(flat)];
}

/** The prose of a language: each line of it, found whole as a line of the page, or anywhere in its text once it is long enough. */
function prose(locale: Locale): string[] {
  const notice = legalNotice(locale);
  return [
    ...PROJECTS.flatMap((project) => {
      const view = projectIn(project, locale);
      return [view.description, ...view.screenshots.map((shot) => shot.alt)];
    }),
    ...fileWords(studioReadme(locale)),
    studioLead(locale),
    ...markdownLines(`../app/content/${locale === "fr" ? "studio.fr" : "studio"}.md`),
    ...fileWords(contactFile(locale)),
    ...fileWords(locale === "fr" ? PRIVACY_NOTICE_FR : PRIVACY_NOTICE),
    notice.title,
    ...notice.sections.flatMap((section) => [section.heading, ...fileWords(section.lines)]),
    ...pagesFor(locale).map((page) => page.description),
    ...README_SLUGS.flatMap((slug) => markdownLines(`../app/content/readme/${locale === "fr" ? "fr/" : ""}${slug}.md`)),
  ];
}

type Foreign = { words: (string | RegExp)[]; prose: string[] };
const cache = new Map<Locale, Foreign>();

/** What `locale` says and the other language doesn't. */
export function onlyIn(locale: Locale): Foreign {
  let found = cache.get(locale);
  if (!found) {
    const there = words(OTHER[locale]).filter((word): word is string => typeof word === "string");
    const thereProse = new Set(prose(OTHER[locale]).map(flat));
    found = {
      words: [...new Set(words(locale))].filter((word) => typeof word !== "string" || (word !== "" && !there.includes(word))),
      prose: [...new Set(prose(locale).map(flat))].filter((line) => line !== "" && !thereProse.has(line)),
    };
    cache.set(locale, found);
  }
  return found;
}

/** Whether a line of text is one of `locale`'s words that the other language doesn't say. */
export function saysIn(text: string, locale: Locale): boolean {
  const line = flat(text);
  return onlyIn(locale).words.some((word) => (typeof word === "string" ? line === word : word.test(line)));
}

/** The length from which a line of prose is looked for anywhere in the page's text, not only as a whole line. */
const LONG = 24;

/**
 * What the page holds now of the other language than `locale`, the page's: a word as a whole line of its text or a whole label, a line
 * of prose as a whole line or, once long, anywhere in its text, an attribute or the head; and each element with a `lang` that is neither
 * the switch's (a language named in its own words) nor gero's output (its own words, in English). The switch's languages and gero's
 * output are not read for words, and neither is the Lab's editor's text, which holds gero's sample files: code, with its comments in
 * English (its label is read).
 */
export async function leftovers(page: Page, locale: Locale): Promise<string[]> {
  const held = await page.evaluate((names) => {
    const skip = "[lang]:not(html), script, style";
    const lines: string[] = [];
    const labels: string[] = [];
    const attributes: string[] = [];
    let text = "";
    const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement;
      if (!parent || parent.closest(`${skip}, textarea`)) continue;
      const content = node.textContent ?? "";
      text += content;
      for (const line of content.split("\n")) if (line.trim()) lines.push(line.trim());
    }
    for (const element of document.querySelectorAll("*")) {
      if (element.closest(skip)) continue;
      for (const attribute of element.attributes) {
        attributes.push(attribute.value);
        if (["aria-label", "title", "alt", "placeholder", "aria-roledescription", "aria-valuetext"].includes(attribute.name) || (element.tagName === "META" && attribute.name === "content")) {
          if (attribute.value.trim()) labels.push(attribute.value.trim());
        }
      }
    }
    const strays: string[] = [];
    for (const element of document.querySelectorAll("[lang]:not(html)")) {
      const lang = element.getAttribute("lang") ?? "";
      const switches = names[lang] !== undefined && (element.textContent ?? "").trim() === names[lang];
      const gero = lang === "en" && element.closest(".app-lab-out-text, .app-lab-state") !== null;
      if (!switches && !gero) strays.push(`lang="${lang}" on <${element.tagName.toLowerCase()} class="${element.getAttribute("class") ?? ""}">: ${(element.textContent ?? "").trim().slice(0, 60)}`);
    }
    return { lines, labels, attributes, text, strays };
  }, LANGUAGE_NAMES as Record<string, string>);

  const foreign = onlyIn(OTHER[locale]);
  const shown = new Set([...held.lines, ...held.labels].map(flat));
  const text = flat(held.text);
  const attributes = held.attributes.map(flat);
  const found = new Set<string>();
  for (const line of shown) if (foreign.words.some((word) => (typeof word === "string" ? line === word : word.test(line)))) found.add(line);
  for (const line of foreign.prose) {
    if (shown.has(line) || (line.length >= LONG && (text.includes(line) || attributes.some((value) => value.includes(line))))) found.add(line);
  }
  return [...found, ...held.strays];
}
