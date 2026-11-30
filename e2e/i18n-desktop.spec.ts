import type { BrowserContext, Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { controlsText } from "../app/os/controls/text";
import { desktopText } from "../app/os/desktop/text";
import { labText } from "../app/os/lab/text";
import { viewerText } from "../app/os/viewer/text";
import { FOLDERS } from "../app/core/projects";
import { commonText, folderName, KINDS, kindName } from "../app/i18n/common";
import type { Message } from "../app/i18n/text";

// The desktop in one language from end to end (docs/i18n-plan.md, "One language per page"): with the `jc-lang` cookie set, every
// window, menu and dialog of the desktop, the viewer, the Lab and the controls is opened, and no message of their dictionaries
// (app/os/{desktop,controls,viewer,lab}/text.ts and app/i18n/common.ts) shows in the other language, in the text or in an
// `aria-label`, a `title` or an `alt`. What other waves translate is left out: the text windows' documents, the Terminal's, Contact's
// and the legal notice's bodies, a project's description and its pictures' alts, and what is marked with a `lang` of its own (the
// switch's languages, gero's output); so is the Lab's editor, which holds gero's own sample files, code with its comments in English.

test.skip(({ isMobile }) => isMobile, "the desktop is for computers");

type Locale = "en" | "fr";
const OTHER: Record<Locale, Locale> = { en: "fr", fr: "en" };

const OTHERS_WORDS = [
  "[lang]:not(html)",
  ".app-doc",
  '[data-app="terminal"] .window-body',
  '[data-app="contact"] .window-body',
  '[data-app="legal"] .window-body',
  ".app-sheet > p:not(.app-dim)",
  ".vw-cap",
  "img",
  "textarea",
].join(", ");

/** A message as the page would show it: a string as it is, a message with values as a pattern, its values anything. */
function shapes(message: Message): (string | RegExp)[] {
  if (typeof message === "string") return [message];
  const say = message as (...args: unknown[]) => string;
  // Once with 1 and once with 777, so a plural that writes its singular apart is caught both ways.
  return [1, 777].map((value) => {
    const sample = say(...Array.from({ length: say.length }, () => value));
    const pattern = sample.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replaceAll(String(value), "(.+?)");
    return new RegExp(`^${pattern}$`);
  });
}

/** Every message of the surface's dictionaries in `locale` whose words differ in the other language, and the projects' kinds. */
function wordsOnlyIn(locale: Locale): (string | RegExp)[] {
  const dictionaries = [desktopText, controlsText, viewerText, labText, commonText] as unknown as Record<Locale, Record<string, Message>>[];
  const words = dictionaries.flatMap((dictionary) =>
    Object.keys(dictionary.en).flatMap((key) => {
      const here = dictionary[locale][key]!;
      const there = dictionary[OTHER[locale]][key]!;
      const same = typeof here === "string" && here === there;
      return same ? [] : shapes(here);
    }),
  );
  const kinds = KINDS.map((kind) => kindName(kind, locale)).filter((name, index) => name !== kindName(KINDS[index]!, OTHER[locale]));
  return [...words, ...kinds];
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
const window = (page: Page, name: string) => page.getByRole("dialog", { name, exact: true });
const menu = (page: Page, name: string) => page.getByRole("menubar").getByRole("menuitem", { name, exact: true });

/**
 * Opens everything the desktop draws, in `locale`'s words, and gathers what is left in the other language each time something new
 * shows: the menus and the dialogs they open, the icons, every folder (by icon and by name), a project's Info, viewer and Readme, the
 * studio's Readme, the Control Panel, and the Lab with a run. Windows cascade over one another, so an item or a button is reached by
 * the keyboard (its focus brings its window to the front) rather than clicked where another window may cover it.
 */
async function walk(page: Page, locale: Locale): Promise<string[]> {
  const t = desktopText[locale];
  const common = commonText[locale];
  const found = new Set<string>();
  const look = async () => {
    for (const text of await leftovers(page, locale)) found.add(text);
  };
  const icon = (name: string) => page.getByRole("listbox", { name: t.desktop }).getByRole("option", { name, exact: true });
  const open = async (target: Locator, name: string) => {
    await target.press("Enter");
    await expect(window(page, name)).toBeVisible();
    await look();
  };

  await page.goto("/projects/hundo");
  await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "desktop");
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
  const info = window(page, t.infoTitle("Hundo"));
  await expect(info).toBeVisible();
  await expect(window(page, t.projects)).toBeVisible();
  await look();

  // A project: its pictures and its Readme.
  await info.getByRole("button", { name: t.viewPictures }).press("Enter");
  const viewer = window(page, t.screenshotsTitle("Hundo"));
  await expect(viewer.getByText(viewerText[locale].count(1, 3))).toBeVisible();
  await viewer.getByRole("button", { name: viewerText[locale].next }).press("Enter");
  await expect(viewer.getByText(viewerText[locale].count(2, 3))).toBeVisible();
  await look();
  await info.getByRole("button", { name: t.openReadme }).press("Enter");
  await expect(window(page, t.readmeTitle("Hundo")).getByRole("heading", { name: "Hundo" })).toBeVisible();
  await look();

  // The folders: the disk, each of Projects' folders, the Trash, and Projects by name.
  await open(icon("Jelly HD"), "Jelly HD");
  await expect(window(page, "Jelly HD").getByRole("option")).toHaveCount(7);
  for (const folder of FOLDERS) await open(window(page, t.projects).getByRole("option", { name: folderName(folder, locale), exact: true }), folderName(folder, locale));
  await open(icon(t.trash), t.trash);
  await expect(window(page, t.trash).getByText(t.noItems)).toBeVisible();
  await menu(page, t.window).click();
  await page.getByRole("menuitemradio", { name: t.projects, exact: true }).click();
  await menu(page, t.view).click();
  await page.getByRole("menuitemradio", { name: t.byName }).click();
  await expect(window(page, t.projects).getByText(t.nameView)).toBeVisible();
  await look();

  // Every menu, open; About and Shut Down..., asked and answered.
  for (const name of ["Jelly-OS", t.file, t.edit, t.view, t.special, t.window]) {
    await menu(page, name).click();
    await expect(page.getByRole("menu")).toBeVisible();
    await look();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
  }
  await menu(page, "Jelly-OS").click();
  await page.getByRole("menuitem", { name: t.about("Jelly-OS") }).click();
  const about = page.getByRole("alertdialog");
  await expect(about).toBeVisible();
  await look();
  await about.getByRole("button", { name: t.ok }).click();
  await expect(about).toHaveCount(0);
  await menu(page, t.special).click();
  await page.getByRole("menuitem", { name: t.shutDown }).click();
  const shutDown = page.getByRole("alertdialog", { name: t.shutDownQuestion("Jelly-OS") });
  await expect(shutDown).toBeVisible();
  await look();
  await shutDown.getByRole("button", { name: t.cancel }).click();
  await expect(shutDown).toHaveCount(0);

  // The studio's Readme, the Control Panel and the Lab, run once.
  await open(icon(t.readme), t.readme);
  await menu(page, "Jelly-OS").click();
  await page.getByRole("menuitem", { name: common.controlPanel }).click();
  await expect(window(page, common.controlPanel).getByRole("radio", { name: controlsText[locale].amber })).toBeVisible();
  await look();
  await open(icon(t.lab), t.lab);
  const lab = window(page, t.lab);
  await lab.getByRole("button", { name: labText[locale].run }).press("Enter");
  await expect(lab.getByRole("status")).toHaveText(labText[locale].halted(1076));
  await look();
  return [...found];
}

test("a French page shows the desktop in French alone", async ({ page, context }) => {
  await setLanguage(context, "fr");
  expect(await walk(page, "fr")).toEqual([]);
});

test("an English page shows the desktop in English alone", async ({ page, context }) => {
  await setLanguage(context, "en");
  expect(await walk(page, "en")).toEqual([]);
});

test("an open window takes the other language the moment the switch is used", async ({ page, context }) => {
  await setLanguage(context, "en");
  await page.goto("/projects/hundo");
  await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "desktop");
  await expect(window(page, "Hundo Info")).toBeVisible();
  await page.getByRole("menuitem", { name: "Language: EN" }).click();
  await page.getByRole("menuitemradio", { name: "Français" }).click();
  const info = window(page, "Infos de Hundo");
  await expect(info).toBeVisible();
  await expect(info.getByText(commonText.fr.stack, { exact: true })).toBeVisible();
  await expect(info.getByRole("button", { name: "Fermer", exact: true })).toBeVisible();
  await menu(page, "Fenêtre").click();
  await expect(page.getByRole("menuitemradio", { name: "Infos de Hundo" })).toBeVisible();
  await page.keyboard.press("Escape");
  expect(await leftovers(page, "fr")).toEqual([]);
});

/** Whether an element lies whole inside the window's body, which clips what overflows it. */
async function inside(body: Locator, element: Locator): Promise<boolean> {
  const [outer, inner] = [await body.boundingBox(), await element.boundingBox()];
  if (!outer || !inner) return false;
  return inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.width <= outer.x + outer.width && inner.y + inner.height <= outer.y + outer.height;
}

for (const size of [{ width: 1280, height: 800 }, { width: 768, height: 520 }]) {
  test(`the Control Panel keeps every row in view in French at ${size.width}x${size.height}`, async ({ page, context }) => {
    await page.setViewportSize(size);
    await setLanguage(context, "fr");
    await page.goto("/");
    await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "desktop");
    await menu(page, "Jelly-OS").click();
    await page.getByRole("menuitem", { name: commonText.fr.controlPanel }).click();
    const panel = window(page, commonText.fr.controlPanel);
    const body = panel.locator(".window-body");
    for (const name of [controlsText.fr.flicker, "Français"]) expect(await inside(body, panel.getByText(name, { exact: true })), name).toBe(true);
  });
}

test("the Control Panel, folded while the language changes, holds its French rows when it unfolds", async ({ page, context }) => {
  await setLanguage(context, "en");
  await page.goto("/");
  await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "desktop");
  await menu(page, "Jelly-OS").click();
  await page.getByRole("menuitem", { name: "Control Panel" }).click();
  await window(page, "Control Panel").getByRole("button", { name: "Collapse" }).click();
  await page.getByRole("menuitem", { name: "Language: EN" }).click();
  await page.getByRole("menuitemradio", { name: "Français" }).click();
  const panel = window(page, commonText.fr.controlPanel);
  await panel.getByRole("button", { name: desktopText.fr.collapse }).click();
  expect(await inside(panel.locator(".window-body"), panel.getByText(controlsText.fr.flicker, { exact: true }))).toBe(true);
});
