import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "./fixtures";
import { PAGES } from "../app/core/pages";
import { screenText } from "../app/os/screen-text";
import { DICTIONARIES, leftovers, setLanguage } from "./i18n-words";

// Every page in one language (docs/i18n-plan.md, "One language per page"): each address the site has, and two it hasn't, loaded with
// the `jc-lang` cookie set to each language, on the desktop and on the phone, holds nothing the site says in the other language
// (e2e/i18n-words.ts) and no `lang` but the switch's. The walks through each surface's windows, dialogs, commands and states are the
// surfaces' own specs (e2e/i18n-desktop, -shell, -phone, -projects and -legal), which read the same words.

/** Every dictionary app/ writes: `export const fooText = texts(` in a `text.ts`, a `*-text.ts` or app/i18n/common.ts. */
function dictionariesInApp(directory = new URL("../app/", import.meta.url)): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) return dictionariesInApp(new URL(`${entry.name}/`, directory));
    if (!/^(text|[\w-]+-text|common)\.ts$/.test(entry.name)) return [];
    return [...readFileSync(new URL(entry.name, directory), "utf8").matchAll(/^export const (\w+) = texts\(/gm)].map((match) => match[1]!);
  });
}

test("the words the walks read are every dictionary's", () => {
  expect(Object.keys(DICTIONARIES).sort()).toEqual(dictionariesInApp().sort());
});

for (const locale of ["fr", "en"] as const) {
  const language = locale === "fr" ? "French" : "English";

  test(`every page, loaded in ${language}, says nothing in the other language`, async ({ page, context, isMobile }) => {
    await setLanguage(context, locale);
    const found: string[] = [];
    for (const { path } of PAGES) {
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", isMobile ? "phone" : "desktop");
      if (isMobile) await expect(page.getByRole("main")).toBeVisible();
      else await expect(page.getByRole("dialog").first()).toBeVisible();
      for (const line of await leftovers(page, locale)) found.push(`${path}: ${line}`);
    }
    // The 404, at an address no route has and at one a project's route takes (its loader runs as the 404 hydrates).
    for (const path of ["/no-such-page", "/projects/no-such"]) {
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.getByText(screenText[locale].notFound)).toBeVisible();
      for (const line of await leftovers(page, locale)) found.push(`${path}: ${line}`);
    }
    expect(found).toEqual([]);
  });
}
