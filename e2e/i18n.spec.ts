import type { BrowserContext, Page } from "@playwright/test";
import { expect, test } from "./fixtures";

// The site in French and English (docs/i18n-plan.md): one address per page, served in the visitor's language by vercel.json's routes
// (the `jc-lang` cookie, else the browser's first language, else English), which scripts/serve.mjs applies here as Vercel does. A page
// served in French is the French prerender (scripts/french.ts): it hydrates as it is, so no English is ever painted first. The switch
// (the menu bar, the Control Panel and the phone's sheet, the phone's header, the shell's `lang`) writes the cookie and redraws the page.

const html = (page: Page) => page.locator("html");
const layout = (page: Page) => page.locator("[data-layout]");
const languageCookie = async (context: BrowserContext) => (await context.cookies()).find((cookie) => cookie.name === "jc-lang")?.value;
const setCookie = (context: BrowserContext, value: string) => context.addCookies([{ name: "jc-lang", value, domain: "127.0.0.1", path: "/" }]);

// Errors a page logs while it loads and hydrates: a French page that didn't match its markup would say so here.
function errorsOf(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  return errors;
}

test.describe("a browser whose first language is French", () => {
  test.use({ locale: "fr-FR" });

  test("gets every page in French at its own address, hydrated with no error", async ({ page }) => {
    const errors = errorsOf(page);
    for (const [path, title] of [
      ["/", "Jellycat Studio"],
      ["/projects/hundo", "Hundo · Jellycat Studio"],
      ["/contact", "Contact · Jellycat Studio"],
      ["/legal-notice", "Mentions légales · Jellycat Studio"],
    ] as const) {
      const response = await page.goto(path);
      expect(response?.headers()["content-language"], path).toBe("fr");
      await expect(html(page), path).toHaveAttribute("lang", "fr");
      await expect(page, path).toHaveTitle(title);
      await expect(page, path).toHaveURL(new RegExp(`${path === "/" ? "/" : path}$`));
      await expect(layout(page), path).not.toHaveAttribute("data-layout", "unknown");
    }
    expect(errors).toEqual([]);
  });

  test("gets English once the cookie says so", async ({ page, context }) => {
    await setCookie(context, "en");
    await page.goto("/legal-notice");
    await expect(html(page)).toHaveAttribute("lang", "en");
    await expect(page).toHaveTitle("Legal notice · Jellycat Studio");
  });

  test("gets the French 404 at an address with no page", async ({ page }) => {
    const response = await page.goto("/no-such-page");
    expect(response?.status()).toBe(404);
    await expect(html(page)).toHaveAttribute("lang", "fr");
    await expect(page.getByText("Il n'y a pas de page à cette adresse.")).toBeVisible();
    await expect(page).toHaveTitle("Page introuvable · Jellycat Studio");
  });
});

test("an English browser gets English, and French once the cookie says so", async ({ page, context }) => {
  const response = await page.goto("/");
  expect(response?.headers()["content-language"]).toBe("en");
  await expect(html(page)).toHaveAttribute("lang", "en");
  await setCookie(context, "fr");
  await page.goto("/contact");
  await expect(html(page)).toHaveAttribute("lang", "fr");
});

test("the 404 is English for an English visitor", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByText("There's no page at this address.")).toBeVisible();
});

test("the old address of the mentions goes to their one address", async ({ page }) => {
  await page.goto("/mentions-legales");
  await expect(page).toHaveURL(/\/legal-notice$/);
});

test("the French files are not served at their own address", async ({ page }) => {
  for (const path of ["/_fr/index.html", "/%5Ffr/index.html"]) expect((await page.goto(path))?.status(), path).toBe(404);
});

test.describe("the desktop's switch", () => {
  test.skip(({ isMobile }) => isMobile, "the desktop is for computers");

  test("the menu bar's language menu redraws the desktop in French, its windows still open, and the next load stays French", async ({ page, context }) => {
    await page.goto("/");
    await expect(layout(page)).toHaveAttribute("data-layout", "desktop");
    await page.getByRole("option", { name: "Projects", exact: true }).dblclick();
    await expect(page.getByRole("dialog", { name: "Projects" })).toBeVisible();
    await page.getByRole("menuitem", { name: "Language: EN" }).click();
    await page.getByRole("menuitemradio", { name: "Français" }).click();
    await expect(html(page)).toHaveAttribute("lang", "fr");
    await expect(page.getByRole("menuitem", { name: /^Langue\s*: FR$/ })).toBeVisible();
    // Projects is still open, its title in French now.
    await expect(page.getByRole("dialog", { name: "Projets" })).toBeVisible();
    await expect(page).toHaveTitle("Jellycat Studio");
    expect(await languageCookie(context)).toBe("fr");
    await page.reload();
    await expect(html(page)).toHaveAttribute("lang", "fr");
  });

  test("the Control Panel's Language switches too, and back", async ({ page, context }) => {
    await page.goto("/");
    await expect(layout(page)).toHaveAttribute("data-layout", "desktop");
    await page.getByRole("menuitem", { name: "Jelly-OS" }).click();
    await page.getByRole("menuitem", { name: "Control Panel" }).click();
    const panel = page.getByRole("dialog", { name: "Control Panel" });
    await panel.getByRole("radio", { name: "Français" }).click();
    await expect(html(page)).toHaveAttribute("lang", "fr");
    // The panel is still open, its title in French now.
    await expect(page.getByRole("dialog", { name: "Panneau de configuration" }).getByRole("radio", { name: "Français" })).toBeChecked();
    await page.getByRole("dialog", { name: "Panneau de configuration" }).getByRole("radio", { name: "English" }).click();
    await expect(html(page)).toHaveAttribute("lang", "en");
    expect(await languageCookie(context)).toBe("en");
  });

  test("the Terminal's lang prints the language and switches it", async ({ page, context }) => {
    await page.goto("/");
    await expect(layout(page)).toHaveAttribute("data-layout", "desktop");
    await page.getByRole("option", { name: "Terminal", exact: true }).dblclick();
    const terminal = page.getByRole("dialog", { name: "Terminal" });
    const input = terminal.getByLabel("Terminal input");
    await input.fill("lang");
    await input.press("Enter");
    // The log's text runs its lines together: the prompt, the line typed, then what it printed.
    await expect(terminal.getByRole("log")).toContainText("guest@jellycat:~$ langen");
    await input.fill("lang fr");
    await input.press("Enter");
    await expect(html(page)).toHaveAttribute("lang", "fr");
    expect(await languageCookie(context)).toBe("fr");
  });
});

test.describe("the phone's switch", () => {
  test.skip(({ isMobile }) => !isMobile, "the phone's page");

  test("the header's button names the other language and switches to it, on the same page", async ({ page, context }) => {
    await page.goto("/projects/hundo");
    await page.getByRole("button", { name: "Français" }).tap();
    await expect(html(page)).toHaveAttribute("lang", "fr");
    await expect(page).toHaveURL(/\/projects\/hundo$/);
    await expect(page).toHaveTitle("Hundo · Jellycat Studio");
    await expect(page.getByRole("button", { name: "English" })).toHaveAttribute("lang", "en");
    expect(await languageCookie(context)).toBe("fr");
  });

  test("the sheet's Language switches too", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Control Panel" }).tap();
    await page.getByRole("dialog", { name: "Control Panel" }).getByRole("radio", { name: "Français" }).tap();
    await expect(html(page)).toHaveAttribute("lang", "fr");
  });
});
