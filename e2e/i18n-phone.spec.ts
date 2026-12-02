import type { Locator, Page, Route } from "@playwright/test";
import { expect, test } from "./fixtures";
import { contactText } from "../app/os/contact/text";
import { phoneText } from "../app/os/phone/text";
import { viewerText } from "../app/os/viewer/text";
import { commonText, folderName } from "../app/i18n/common";
import { leftovers, setLanguage, type Locale } from "./i18n-words";

// The phone and the contact form in one language from end to end (docs/i18n-plan.md, "One language per page"): with the `jc-lang`
// cookie set, the phone's pages (the home page, a project's page, the contact page), its two dialogs (the viewer and the Control Panel's
// sheet) and the contact form in both looks, with each of its states, are opened, and nothing the site says in the other language shows
// (e2e/i18n-words.ts: every dictionary, the kinds and folders, the projects' prose, the Readme, the READMEs, the notices), in the text,
// a label or the head, and no element but the switch carries a `lang`.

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
  const t = { ...commonText[locale], ...phoneText[locale] };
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

  // The About sheet, from the footer's Jelly-OS 1.0: the build's rows and the credits.
  await page.getByRole("contentinfo").getByRole("button", { name: "Jelly-OS 1.0" }).click();
  const about = page.getByRole("dialog", { name: "Jelly-OS 1.0" });
  await expect(about.getByText(t.builtWith)).toBeVisible();
  await look();
  await about.getByRole("button", { name: t.close }).click();
  await expect(about).toHaveCount(0);

  // A project's page and its viewer, stepped once.
  await page.goto("/projects/hundo");
  await expect(page.getByRole("heading", { level: 1, name: "Hundo" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: t.projects })).toBeVisible();
  await look();
  await page.locator(".ph-shots button").first().click();
  const viewer = page.getByRole("dialog", { name: t.screenshotsTitle("Hundo") });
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
  const window = page.getByRole("dialog", { name: commonText[locale].contact, exact: true });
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
