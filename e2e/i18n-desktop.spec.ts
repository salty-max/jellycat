import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { bitmapText } from "../app/os/bitmap/text";
import { controlsText } from "../app/os/controls/text";
import { desktopText } from "../app/os/desktop/text";
import { labText } from "../app/os/lab/text";
import { viewerText } from "../app/os/viewer/text";
import { FOLDERS } from "../app/core/projects";
import { commonText, folderName } from "../app/i18n/common";
import { leftovers, setLanguage, type Locale } from "./i18n-words";

// The desktop in one language from end to end (docs/i18n-plan.md, "One language per page"): with the `jc-lang` cookie set, every
// window, menu and dialog of the desktop, the viewer, the Lab and the controls is opened, and nothing the site says in the other
// language shows (e2e/i18n-words.ts: every dictionary, the projects' prose, the studio's files, the notices, the READMEs), in the text,
// a label or the head, and no element but the switch carries a `lang`.

test.skip(({ isMobile }) => isMobile, "the desktop is for computers");

const window = (page: Page, name: string) => page.getByRole("dialog", { name, exact: true });
const menu = (page: Page, name: string) => page.getByRole("menubar").getByRole("menuitem", { name, exact: true });

/**
 * Opens everything the desktop draws, in `locale`'s words, and gathers what is left in the other language each time something new
 * shows: the menus and the dialogs they open, the icons, every folder (by icon and by name), a project's Info, viewer and Readme, the
 * studio's Readme, the Control Panel, and the Lab with a run. Windows cascade over one another, so an item or a button is reached by
 * the keyboard (its focus brings its window to the front) rather than clicked where another window may cover it.
 */
async function walk(page: Page, locale: Locale): Promise<string[]> {
  const t = { ...commonText[locale], ...desktopText[locale] };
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
  await expect(window(page, t.readme)).toBeVisible();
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
  await expect(window(page, "Jelly HD").getByRole("option")).toHaveCount(9);
  await open(icon(t.projects), t.projects);
  for (const folder of FOLDERS) await open(window(page, t.projects).getByRole("option", { name: folderName(folder, locale), exact: true }), folderName(folder, locale));
  await open(icon(t.trash), t.trash);
  await expect(window(page, t.trash).getByText(t.noItems)).toBeVisible();
  await menu(page, t.window).click();
  await page.getByRole("menuitemradio", { name: t.projects, exact: true }).click();
  await menu(page, t.view).click();
  await page.getByRole("menuitemradio", { name: t.byName }).click();
  await expect(window(page, t.projects).getByText(t.nameView)).toBeVisible();
  await look();

  // Every menu, open, for each kind of thing in front (a folder, the Readme with Edit, the desktop with Clean Up); About and Shut
  // Down..., asked and answered.
  const everyMenu = async (names: readonly string[]) => {
    for (const name of names) {
      await menu(page, name).click();
      await expect(page.getByRole("menu")).toBeVisible();
      await look();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("menu")).toHaveCount(0);
    }
  };
  await everyMenu(["Jelly-OS", t.file, t.view, t.special, t.window]);
  await menu(page, t.window).click();
  await page.getByRole("menuitemradio", { name: t.readme, exact: true }).click();
  await everyMenu([t.file, t.edit]);
  await icon(t.trash).focus();
  await everyMenu([t.file, t.view]);
  await menu(page, "Jelly-OS").click();
  await page.getByRole("menuitem", { name: t.about("Jelly-OS") }).click();
  const about = page.getByRole("alertdialog");
  await expect(about).toBeVisible();
  await look();
  // Its credits, behind the cat.
  await about.getByRole("button", { name: t.credits }).click();
  await expect(about.getByText(t.builtWith)).toBeVisible();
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

  // Bitmap, from Jelly HD: a pixel laid and said, another tool picked and said, a corner set and dropped, its File and Edit.
  const paint = bitmapText[locale];
  await open(window(page, "Jelly HD").getByRole("option", { name: common.bitmap, exact: true }), common.bitmap);
  const bitmap = window(page, common.bitmap);
  await expect(bitmap.getByRole("application", { name: paint.drawing })).toBeFocused();
  await page.keyboard.press("Space");
  await expect(bitmap.getByRole("status")).toHaveText(paint.onInk(64, 48));
  await look();
  await bitmap.getByRole("radio", { name: paint.pencil }).focus();
  await page.keyboard.press("ArrowUp");
  await expect(bitmap.getByRole("status")).toHaveText(`${paint.fill}, ${paint.ink}`);
  await page.keyboard.press("ArrowUp");
  await bitmap.getByRole("application").focus();
  await page.keyboard.press("Space");
  await expect(bitmap.getByRole("status")).toHaveText(paint.corner(64, 48));
  await look();
  await page.keyboard.press("Escape");
  await expect(bitmap.getByRole("status")).toHaveText(paint.cornerDropped);
  await look();
  await everyMenu([t.file, t.edit]);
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

test("a project's Info, folded while the language changes, unfolds whole in French", async ({ page, context }) => {
  await setLanguage(context, "en");
  await page.goto("/projects/hundo");
  await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "desktop");
  await window(page, "Hundo Info").getByRole("button", { name: "Collapse" }).click();
  await page.getByRole("menuitem", { name: "Language: EN" }).click();
  await page.getByRole("menuitemradio", { name: "Français" }).click();
  const info = window(page, commonText.fr.infoTitle("Hundo"));
  await info.getByRole("button", { name: desktopText.fr.collapse }).click();
  expect(await inside(info.locator(".window-body"), info.getByRole("button", { name: desktopText.fr.openReadme }))).toBe(true);
});
