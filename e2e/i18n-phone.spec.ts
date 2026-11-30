import type { BrowserContext, Locator, Page, Route } from "@playwright/test";
import { expect, test } from "./fixtures";
import { contactText } from "../app/os/contact/text";
import { phoneText } from "../app/os/phone/text";
import { viewerText } from "../app/os/viewer/text";
import { FOLDERS } from "../app/core/projects";
import { commonText, folderName, KINDS, kindName } from "../app/i18n/common";
import type { Message } from "../app/i18n/text";

// The phone and the contact form in one language from end to end (docs/i18n-plan.md, "One language per page"): with the `jc-lang`
// cookie set, the phone's pages (the home page, a project's page, the contact page), its two dialogs (the viewer and the Control Panel's
// sheet) and the contact form in both looks, with each of its states, are opened, and no message of their dictionaries
// (app/os/{phone,contact,viewer}/text.ts and app/i18n/common.ts), no project's kind and no folder's name shows in the other language, in the text or in an `aria-label`, a
// `title`, an `alt` or a `placeholder`. What other waves translate is left out: the READMEs (the studio's and the projects'), a
// project's description and its pictures' alts and captions, and what is marked with a `lang` of its own (the switch's language). The
// desktop's own words are e2e/i18n-desktop.spec.ts's.

type Locale = "en" | "fr";
const OTHER: Record<Locale, Locale> = { en: "fr", fr: "en" };

const OTHERS_WORDS = [
  "[lang]:not(html)",
  ".rd-md",
  ".app-doc",
  '[data-app="terminal"] .window-body',
  '[data-app="legal"] .window-body',
  // A project's card's description (its card links to its page); the sections' cards' lines are this surface's own.
  '.ph-card:has(a[href^="/projects/"]) > p:not(.text-phosphor-dim)',
  ".ph-pj > p:not(.text-phosphor-dim)",
  "figcaption",
  "img",
].join(", ");

/** A message as the page would show it: a string as it is (trimmed: a link may follow it), a message with values as a pattern. */
function shapes(message: Message): (string | RegExp)[] {
  if (typeof message === "string") return [message.trim()];
  const say = message as (...args: unknown[]) => string;
  // Once with 1 and once with 777, so a plural that writes its singular apart is caught both ways.
  return [1, 777].map((value) => {
    const sample = say(...Array.from({ length: say.length }, () => value));
    const pattern = sample.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replaceAll(String(value), "(.+?)");
    return new RegExp(`^${pattern}$`);
  });
}

/** Every message of the surface's dictionaries in `locale` whose words differ in the other language, the projects' kinds and the folders' names. */
function wordsOnlyIn(locale: Locale): (string | RegExp)[] {
  const dictionaries = [phoneText, contactText, viewerText, commonText] as unknown as Record<Locale, Record<string, Message>>[];
  const words = dictionaries.flatMap((dictionary) =>
    Object.keys(dictionary.en).flatMap((key) => {
      const here = dictionary[locale][key]!;
      const there = dictionary[OTHER[locale]][key]!;
      const same = typeof here === "string" && here === there;
      return same ? [] : shapes(here);
    }),
  );
  const kinds = KINDS.map((kind) => kindName(kind, locale)).filter((name, index) => name !== kindName(KINDS[index]!, OTHER[locale]));
  const folders = FOLDERS.map((folder) => folderName(folder, locale)).filter((name, index) => name !== folderName(FOLDERS[index]!, OTHER[locale]));
  return [...words, ...kinds, ...folders];
}

/** Every piece of text the page shows now, line by line, and every label a screen reader reads, outside the other waves' words. */
function shown(page: Page): Promise<string[]> {
  return page.evaluate((others) => {
    const found = new Set<string>();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement;
      if (!parent || parent.closest(others) || parent.closest("script, style")) continue;
      for (const line of (node.textContent ?? "").split("\n")) if (line.trim()) found.add(line.trim());
    }
    for (const element of document.querySelectorAll("[aria-label], [title], [alt], [placeholder]")) {
      if (element.closest(others)) continue;
      for (const name of ["aria-label", "title", "alt", "placeholder"]) {
        const value = element.getAttribute(name)?.trim();
        if (value) found.add(value);
      }
    }
    return [...found];
  }, OTHERS_WORDS);
}

/** Says which of the page's words belong to the other language. */
async function leftovers(page: Page, locale: Locale): Promise<string[]> {
  const foreign = wordsOnlyIn(OTHER[locale]);
  return (await shown(page)).filter((text) => foreign.some((word) => (typeof word === "string" ? text === word : word.test(text))));
}

const setLanguage = (context: BrowserContext, locale: Locale) => context.addCookies([{ name: "jc-lang", value: locale, domain: "127.0.0.1", path: "/" }]);

/**
 * Stubs the contact function (scripts/serve.mjs serves files only): each post waits for the test to answer it, so the form's
 * `Sending...` can be read before the answer comes.
 */
async function stubContact(page: Page) {
  const waiting: Route[] = [];
  await page.route("**/api/contact", (route) => void waiting.push(route));
  return {
    answer: async (status: number, json: unknown) => {
      await expect.poll(() => waiting.length).toBeGreaterThan(0);
      await waiting.shift()!.fulfill({ status, json });
    },
  };
}

/**
 * Fills the form and sends it once for each answer the function gives (a field refused, sent too soon, a failure, sent), gathering
 * what is left in the other language at each state, `Sending...` included.
 */
async function sendEach(page: Page, form: Locator, locale: Locale, look: () => Promise<void>) {
  const t = contactText[locale];
  const contact = await stubContact(page);
  const answers: [number, unknown, string | null][] = [
    [400, { error: "invalid", fields: ["name", "email", "message"] }, null],
    [400, { error: "fast" }, t.fast],
    [503, { error: "send" }, null],
    [200, { ok: true }, t.sent],
  ];
  for (const [status, json, says] of answers) {
    await form.getByLabel(t.name, { exact: true }).fill("Ada Lovelace");
    await form.getByLabel(t.email, { exact: true }).fill("ada@example.com");
    await form.getByLabel(t.message, { exact: true }).fill("Hello from the test.");
    await form.getByRole("button", { name: t.send }).click();
    await expect(form.getByRole("status")).toHaveText(t.sending);
    await look();
    await contact.answer(status, json);
    if (says) await expect(form.getByRole("status")).toHaveText(says);
    else if (status === 400) await expect(form.getByText(t.nameError)).toBeVisible();
    else await expect(form.getByRole("status")).toContainText(t.failed.trim());
    await look();
  }
}

/**
 * Opens everything the phone draws, in `locale`'s words, and gathers what is left in the other language each time something new
 * shows: the home page, the Control Panel's sheet, a project's page with its viewer, and the contact page with each of the form's
 * states.
 */
async function walkPhone(page: Page, locale: Locale): Promise<string[]> {
  const t = phoneText[locale];
  const common = commonText[locale];
  const found = new Set<string>();
  const look = async () => {
    for (const text of await leftovers(page, locale)) found.add(text);
  };

  await page.goto("/");
  await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "phone");
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
  await expect(page.getByRole("navigation", { name: t.onThisPage })).toBeVisible();
  await look();

  // The Control Panel's sheet, from the header's button.
  await page.getByRole("button", { name: common.controlPanel }).click();
  const sheet = page.getByRole("dialog", { name: common.controlPanel });
  await expect(sheet.getByRole("heading", { name: common.controlPanel })).toBeVisible();
  await look();
  await sheet.getByRole("button", { name: t.close }).click();
  await expect(sheet).toHaveCount(0);

  // A project's page and its viewer, stepped once.
  await page.goto("/projects/hundo");
  await expect(page.getByRole("heading", { level: 1, name: "Hundo" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: t.projects })).toBeVisible();
  await look();
  await page.locator(".ph-shots button").first().click();
  const viewer = page.getByRole("dialog", { name: t.screenshotsOf("Hundo") });
  await expect(viewer.getByRole("status")).toHaveText(viewerText[locale].count(1, 3));
  await look();
  await viewer.getByRole("button", { name: t.nextPicture }).click();
  await expect(viewer.getByRole("status")).toHaveText(viewerText[locale].count(2, 3));
  await look();
  await viewer.getByRole("button", { name: t.close }).click();
  await expect(viewer).toHaveCount(0);

  // A project outside Web, whose folder's name differs in the other language: the link back to it.
  await page.goto("/projects/gero");
  await expect(page.getByRole("main").getByRole("link", { name: folderName("engines", locale), exact: true })).toHaveAttribute("href", "/#engines");
  await look();

  // The contact page, and the form's every state.
  await page.goto("/contact");
  const main = page.getByRole("main");
  await expect(main.getByRole("region", { name: contactText[locale].notice })).toBeVisible();
  await look();
  await sendEach(page, main, locale, look);
  return [...found];
}

/** The Contact window on the desktop, opened at /contact, with each of the form's states. */
async function walkDesktop(page: Page, locale: Locale): Promise<string[]> {
  const found = new Set<string>();
  const look = async () => {
    for (const text of await leftovers(page, locale)) found.add(text);
  };
  await page.goto("/contact");
  await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "desktop");
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
  const window = page.getByRole("dialog", { name: contactText[locale].contact, exact: true });
  await expect(window.getByRole("region", { name: contactText[locale].notice })).toBeVisible();
  await look();
  await sendEach(page, window, locale, look);
  return [...found];
}

for (const locale of ["fr", "en"] as const) {
  const language = locale === "fr" ? "French" : "English";
  test(`a ${language} page shows the phone or the Contact window in ${language} alone`, async ({ page, context, isMobile }) => {
    await setLanguage(context, locale);
    expect(await (isMobile ? walkPhone(page, locale) : walkDesktop(page, locale))).toEqual([]);
  });
}

test("the phone's contact page takes the other language the moment the switch is used, the notice with it", async ({ page, context, isMobile }) => {
  test.skip(!isMobile, "the phone's header has the switch as a button");
  await setLanguage(context, "en");
  await page.goto("/contact");
  await expect(page.getByLabel("Email", { exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Privacy notice" })).toContainText("I receive your name");
  await page.getByRole("button", { name: "Français" }).click();
  await expect(page.getByLabel("E-mail", { exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Confidentialité" })).toContainText("Je reçois votre nom");
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "Mentions légales" })).toBeVisible();
  expect(await leftovers(page, "fr")).toEqual([]);
});
