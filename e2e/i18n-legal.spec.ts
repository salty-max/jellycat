import type { BrowserContext, Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { expect, test } from "./fixtures";
import { legalNotice } from "../app/core/legal";
import { contactFile, plainText, STUDIO_NAME, studioReadme } from "../app/core/studio";
import { commonText } from "../app/i18n/common";
import { contactText } from "../app/os/contact/text";
import { desktopText } from "../app/os/desktop/text";
import { studioLead } from "../app/os/phone/text";
import { shellUiText } from "../app/os/shell/text";

// The studio's files and the legal notice in one language (docs/i18n-plan.md, "One language per page"): with the `jc-lang` cookie
// set, what shows them is opened (the desktop's Readme window, `cat contact.txt` and `cat legal-notice.txt` in its Terminal, the legal
// window from the cat menu and from its address; the phone's home page and its /legal-notice page), each shows the page's language's
// words, and none of the other language's is on the page: in its text, an attribute, or the head. Round 1's specs leave these words
// out of theirs.

type Locale = "en" | "fr";
const OTHER: Record<Locale, Locale> = { en: "fr", fr: "en" };

/** Spaces as one, the no-break space included: the page's text and the files' compare whatever spacing draws them. */
const flat = (text: string) => text.replace(/\s+/g, " ").trim();

/**
 * The studio Readme's rest in a language, as the page shows its words: a heading's, a paragraph's, each list item's. Read from the file
 * (app/core/studio-readme.ts reads it through Vite, which the specs' loader isn't), its marks dropped: the README subset's `##`, `- `,
 * code spans' backticks and links' targets.
 */
const rest = (locale: Locale): { headings: string[]; lines: string[] } => {
  const file = readFileSync(new URL(`../app/content/${locale === "fr" ? "studio.fr" : "studio"}.md`, import.meta.url), "utf8");
  const lines = file.split("\n").filter((line) => line.trim());
  const words = (line: string) => line.replace(/^(## |- )/, "").replace(/`([^`]*)`/g, "$1").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
  return { headings: lines.filter((line) => line.startsWith("## ")).map(words), lines: lines.map(words) };
};

/** Every line of the studio's files and of the legal notice in a language. */
function words(locale: Locale): string[] {
  const notice = legalNotice(locale);
  return [
    ...plainText(studioReadme(locale)).split("\n"),
    ...rest(locale).lines,
    ...plainText(contactFile(locale)).split("\n"),
    notice.title,
    ...notice.sections.flatMap((section) => [section.heading, ...section.lines.map((line) => plainText([line]))]),
  ]
    .map(flat)
    .filter(Boolean);
}

/** The lines of a language that the other doesn't say ("Jellycat Studio", "Vercel Inc." and the GitHub row are in both). */
const wordsOnlyIn = (locale: Locale) => {
  const there = new Set(words(OTHER[locale]));
  return [...new Set(words(locale))].filter((line) => !there.has(line));
};

/**
 * Says which of the other language's lines the page holds now: a short one (a heading) as a whole line of the page's text, a long one
 * anywhere in it, in an attribute, or in the head.
 */
async function leftovers(page: Page, locale: Locale): Promise<string[]> {
  const { lines, all } = await page.evaluate(() => {
    const lines: string[] = document.body.innerText.split("\n");
    const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.parentElement?.closest("script, style")) lines.push(node.textContent ?? "");
    }
    for (const element of document.querySelectorAll("*")) for (const attribute of element.attributes) lines.push(attribute.value);
    return { lines, all: document.body.textContent ?? "" };
  });
  const shown = new Set(lines.map(flat));
  const text = flat(all);
  return wordsOnlyIn(OTHER[locale]).filter((line) => shown.has(line) || (line.length >= 24 && (text.includes(line) || [...shown].some((each) => each.includes(line)))));
}

const setLanguage = (context: BrowserContext, locale: Locale) => context.addCookies([{ name: "jc-lang", value: locale, domain: "127.0.0.1", path: "/" }]);
const window = (page: Page, name: string) => page.getByRole("dialog", { name, exact: true });

/** The headings a notice is drawn with: its title (`h2`), then its sections' (`h3`). */
const headings = (locale: Locale) => {
  const notice = legalNotice(locale);
  return { title: notice.title, sections: notice.sections.map((section) => section.heading) };
};

for (const locale of ["fr", "en"] as const) {
  const language = locale === "fr" ? "French" : "English";
  const common = commonText[locale];
  const lead = plainText(studioReadme(locale)).split("\n").filter(Boolean);
  const restHeadings = rest(locale).headings;

  test(`${locale === "fr" ? "a" : "an"} ${language} desktop shows the Readme, contact.txt and the legal notice in ${language} alone`, async ({ page, context, isMobile }) => {
    test.skip(isMobile, "the desktop's windows and Terminal");
    await setLanguage(context, locale);
    const found = new Set<string>();
    const look = async () => {
      for (const line of await leftovers(page, locale)) found.add(line);
    };
    const d = desktopText[locale];
    const ui = shellUiText[locale];

    // The opening composition's Readme: the lead and the rest's headings.
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    const readme = window(page, d.readme);
    for (const line of lead) await expect(readme).toContainText(line);
    for (const heading of restHeadings) await expect(readme.getByRole("heading", { name: heading, exact: true })).toBeAttached();
    await look();

    // The Terminal: contact.txt, then the notice as a file.
    const terminal = window(page, d.terminal);
    const input = terminal.getByLabel(ui.input, { exact: true });
    await input.fill("cat contact.txt");
    await input.press("Enter");
    for (const line of plainText(contactFile(locale)).split("\n")) await expect(terminal.getByRole("log")).toContainText(line);
    await input.fill("cat legal-notice.txt");
    await input.press("Enter");
    const { title, sections } = headings(locale);
    for (const line of [`# ${title}`, ...sections.map((heading) => `## ${heading}`)]) await expect(terminal.getByRole("log")).toContainText(line);
    await look();

    // The cat menu's item: the window, named and titled in the language, its notice alone.
    await page.getByRole("menubar").getByRole("menuitem", { name: "Jelly-OS", exact: true }).click();
    await page.getByRole("menuitem", { name: common.legalTitle, exact: true }).click();
    const legal = window(page, common.legalTitle);
    await expect(legal.getByRole("heading", { level: 2 })).toHaveText([title]);
    await expect(legal.getByRole("heading", { level: 3 })).toHaveText(sections);
    await expect(legal.locator(".window-body [lang]")).toHaveCount(0);
    await look();

    // Its address opens the same window.
    await page.goto("/legal-notice");
    await expect(window(page, common.legalTitle).getByRole("heading", { level: 2 })).toHaveText([title]);
    await expect(page).toHaveTitle(`${common.legalTitle} · ${STUDIO_NAME}`);
    await look();
    expect([...found]).toEqual([]);
  });

  test(`${locale === "fr" ? "a" : "an"} ${language} phone shows the Readme, its contact and the legal notice in ${language} alone`, async ({ page, context, isMobile }) => {
    test.skip(!isMobile, "the phone's pages");
    await setLanguage(context, locale);
    const found = new Set<string>();
    const look = async () => {
      for (const line of await leftovers(page, locale)) found.add(line);
    };

    // The home page: the lead as its paragraph, the contact rows, the Readme's rest.
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    const main = page.getByRole("main");
    await expect(main.getByText(studioLead(locale), { exact: true })).toBeVisible();
    // contact.txt's rows: a row's label and its address are apart there, so the leftovers' whole lines don't reach them.
    await expect(main.locator(".ph-kv dt")).toHaveText([contactText[locale].email, "GitHub", "LinkedIn"]);
    for (const heading of restHeadings) await expect(main.getByRole("heading", { name: heading, exact: true })).toBeAttached();
    await look();

    // The footer's link: the page, its h1 and its notice in the language, no `lang` of their own.
    await page.getByRole("contentinfo").getByRole("link", { name: common.legalTitle }).click();
    await expect(page).toHaveURL(/\/legal-notice$/);
    const { title, sections } = headings(locale);
    await expect(main.getByRole("heading", { level: 1 })).toHaveText(common.legalTitle);
    await expect(main.getByRole("heading", { level: 2 })).toHaveText([title]);
    await expect(main.getByRole("heading", { level: 3 })).toHaveText(sections);
    await expect(main.locator("[lang]")).toHaveCount(0);
    await look();

    // The page loaded at its address, as a search result opens it.
    await page.goto("/legal-notice");
    await expect(main.getByRole("heading", { level: 1 })).toHaveText(common.legalTitle);
    await expect(page).toHaveTitle(`${common.legalTitle} · ${STUDIO_NAME}`);
    await look();
    expect([...found]).toEqual([]);
  });
}

test("the open Readme and legal windows, and the Terminal's files, take the other language the moment the switch is used", async ({ page, context, isMobile }) => {
  test.skip(isMobile, "the desktop's menu bar has the switch as a menu");
  await setLanguage(context, "en");
  await page.goto("/");
  await page.getByRole("menubar").getByRole("menuitem", { name: "Jelly-OS", exact: true }).click();
  await page.getByRole("menuitem", { name: "Legal notice", exact: true }).click();
  await expect(window(page, "Legal notice").getByRole("heading", { level: 2 })).toHaveText(["Legal notice"]);
  await expect(window(page, "Readme")).toContainText("I'm Max.");

  await page.getByRole("menuitem", { name: "Language: EN" }).click();
  await page.getByRole("menuitemradio", { name: "Français" }).click();
  const legal = window(page, "Mentions légales");
  await expect(legal.getByRole("heading", { level: 2 })).toHaveText(["Mentions légales"]);
  await expect(legal.getByRole("heading", { level: 3 })).toHaveText(headings("fr").sections);
  await expect(window(page, "Lisez-moi")).toContainText("Je suis Max.");
  const terminal = window(page, "Terminal");
  const input = terminal.getByLabel(shellUiText.fr.input, { exact: true });
  await input.fill("cat contact.txt");
  await input.press("Enter");
  await expect(terminal.getByRole("log")).toContainText(plainText(contactFile("fr")).split("\n")[0]!);
  expect(await leftovers(page, "fr")).toEqual([]);
});
