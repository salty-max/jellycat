import type { BrowserContext, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { PROJECTS, projectBySlug, projectIn } from "../app/core/projects";
import { desktopText } from "../app/os/desktop/text";
import { phoneText } from "../app/os/phone/text";
import { shellUiText } from "../app/os/shell/text";
import { viewerText } from "../app/os/viewer/text";

// The projects' prose in one language (docs/i18n-plan.md, "One language per page"): with the `jc-lang` cookie set, what shows a
// project's description or its pictures' alts is opened (the phone's home page, a project's page with its captions and its viewer;
// the desktop's Info window, its viewer and the Terminal's card), and each shows the page's language's prose, and none of the other
// language's is anywhere on the page: in its text, an attribute, or the head's meta description. Round 1's specs
// (e2e/i18n-desktop.spec.ts, e2e/i18n-phone.spec.ts) leave this prose out of theirs.

type Locale = "en" | "fr";
const OTHER: Record<Locale, Locale> = { en: "fr", fr: "en" };

/** Every description and alt in a language. */
const prose = (locale: Locale): string[] =>
  PROJECTS.flatMap((project) => {
    const view = projectIn(project, locale);
    return [view.description, ...view.screenshots.map((shot) => shot.alt)];
  });

/** Says which of the other language's descriptions and alts the page holds now, in its text or in any attribute (the head's included). */
async function leftovers(page: Page, locale: Locale): Promise<string[]> {
  const held = await page.evaluate(() => {
    const found: string[] = [];
    const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.parentElement?.closest("script, style")) found.push(node.textContent ?? "");
    }
    for (const element of document.querySelectorAll("*")) for (const attribute of element.attributes) found.push(attribute.value);
    return found;
  });
  return prose(OTHER[locale]).filter((words) => held.some((text) => text.includes(words)));
}

const setLanguage = (context: BrowserContext, locale: Locale) => context.addCookies([{ name: "jc-lang", value: locale, domain: "127.0.0.1", path: "/" }]);
const window = (page: Page, name: string) => page.getByRole("dialog", { name, exact: true });

for (const locale of ["fr", "en"] as const) {
  const language = locale === "fr" ? "French" : "English";

  test(`${locale === "fr" ? "a" : "an"} ${language} page shows the projects' descriptions and alts in ${language} alone`, async ({ page, context, isMobile }) => {
    await setLanguage(context, locale);
    const found = new Set<string>();
    const look = async () => {
      for (const words of await leftovers(page, locale)) found.add(words);
    };
    const hundo = projectIn(projectBySlug("hundo")!, locale);
    const wowLocker = projectIn(projectBySlug("wow-locker")!, locale);

    if (isMobile) {
      const t = phoneText[locale];
      // The home page: every project's card.
      await page.goto("/");
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      for (const project of PROJECTS) await expect(page.locator(".ph-card p").getByText(projectIn(project, locale).description, { exact: true })).toBeAttached();
      await look();

      // A project's page: its description, its meta, its pictures' alts and captions, and its viewer.
      await page.goto("/projects/hundo");
      await expect(page.getByRole("main").getByText(hundo.description, { exact: true })).toBeVisible();
      await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", hundo.description);
      await expect(page.locator("figcaption")).toHaveText(hundo.screenshots.map((shot) => shot.alt));
      for (const shot of hundo.screenshots) await expect(page.locator(".ph-shots").getByRole("img", { name: shot.alt, exact: true })).toBeAttached();
      await look();
      await page.locator(".ph-shots button").first().click();
      const viewer = page.getByRole("dialog", { name: t.screenshotsOf("Hundo") });
      await expect(viewer.getByRole("img", { name: hundo.screenshots[0]!.alt, exact: true })).toBeVisible();
      await look();
      await viewer.getByRole("button", { name: t.close }).click();

      // The longest description.
      await page.goto("/projects/wow-locker");
      await expect(page.getByRole("main").getByText(wowLocker.description, { exact: true })).toBeVisible();
      await look();
    } else {
      const d = desktopText[locale];
      // A project's address: its Info window, its meta and its viewer.
      await page.goto("/projects/hundo");
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      const info = window(page, d.infoTitle("Hundo"));
      await expect(info.getByText(hundo.description, { exact: true })).toBeVisible();
      await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", hundo.description);
      await look();
      await info.getByRole("button", { name: d.viewPictures }).press("Enter");
      const viewer = window(page, d.screenshotsTitle("Hundo"));
      await expect(viewer.getByRole("img", { name: hundo.screenshots[0]!.alt, exact: true })).toBeVisible();
      await viewer.getByRole("button", { name: viewerText[locale].next }).press("Enter");
      await expect(viewer.getByRole("img", { name: hundo.screenshots[1]!.alt, exact: true })).toBeVisible();
      await look();

      // browse's card, in a zoomed Terminal (the opening composition's is too short for browse's panes), reached as
      // e2e/i18n-shell.spec.ts reaches it.
      await page.goto("/");
      const ui = shellUiText[locale];
      const terminal = window(page, d.terminal);
      const input = terminal.getByLabel(ui.input, { exact: true });
      await terminal.getByRole("button", { name: d.zoom, exact: true }).click();
      await input.fill("browse");
      await input.press("Enter");
      const list = terminal.getByRole("group", { name: ui.directory });
      const selection = terminal.getByRole("region", { name: ui.selection });
      await expect(list).toBeVisible();
      await input.press("Enter");
      await expect(selection).toHaveText(ui.parent);
      const selected = list.locator('[aria-current="true"]');
      for (const name of ["web/", "hundo/"]) {
        for (let step = 0; step < 12 && (await selected.textContent()) !== name; step++) await input.press("j");
        await expect(selected).toHaveText(name);
        if (name === "web/") await input.press("Enter");
      }
      await expect(selection.getByText(hundo.description, { exact: true })).toBeVisible();
      await look();

      // The Terminal's card, and the Info window it opens.
      await page.goto("/");
      await input.fill("open wow-locker");
      await input.press("Enter");
      await expect(window(page, d.terminal).getByText(wowLocker.description, { exact: true })).toBeVisible();
      await expect(window(page, d.infoTitle("WoWLocker")).getByText(wowLocker.description, { exact: true })).toBeVisible();
      await look();
    }
    expect([...found]).toEqual([]);
  });
}

test("an open Info window and the viewer take the other language's prose the moment the switch is used", async ({ page, context, isMobile }) => {
  test.skip(isMobile, "the desktop's menu bar has the switch as a menu");
  await setLanguage(context, "en");
  const [en, fr] = (["en", "fr"] as const).map((locale) => projectIn(projectBySlug("hundo")!, locale));
  await page.goto("/projects/hundo");
  await window(page, "Hundo Info").getByRole("button", { name: desktopText.en.viewPictures }).press("Enter");
  await expect(window(page, "Hundo Screenshots").getByRole("img", { name: en!.screenshots[0]!.alt, exact: true })).toBeVisible();
  await page.getByRole("menuitem", { name: "Language: EN" }).click();
  await page.getByRole("menuitemradio", { name: "Français" }).click();
  await expect(window(page, "Infos de Hundo").getByText(fr!.description, { exact: true })).toBeVisible();
  await expect(window(page, "Captures d'écran de Hundo").getByRole("img", { name: fr!.screenshots[0]!.alt, exact: true })).toBeVisible();
  expect(await leftovers(page, "fr")).toEqual([]);
});
