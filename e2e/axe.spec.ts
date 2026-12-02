import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./fixtures";
import type { Page } from "@playwright/test";

// axe on whole pages, which the stories' axe never sees: before any script runs, the phone's page and the desktop's boot screen are
// both in the page (the CSS shows one), where two h1s, a landmark or an id twice would break; then the OS once it's up, and on the
// phone its two dialogs. Each test runs on both Playwright projects. The rules are WCAG 2.2 A and AA (target-size included) and axe's best practices.

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

const PAGES = [
  ["the home page", "/"],
  ["a project page", "/projects/hundo"],
  ["the contact page", "/contact"],
  ["the mentions légales", "/legal-notice"],
  ["404.html at a nested address", "/no/such/page"],
] as const;

async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  // The rule and the elements it names, so a failure says what to fix.
  expect(violations.map((violation) => `${violation.id}: ${violation.nodes.map((node) => node.target.join(" ")).join(", ")}`)).toEqual([]);
}

for (const [name, address] of PAGES) {
  test(`${name}, as prerendered, before the app's code loads`, async ({ page }) => {
    // The page's inline scripts run (axe needs scripts on), but none of the app's modules load, so React never hydrates and the
    // markup stays as the server rendered it, both layouts in it.
    await page.route(/\/assets\/[^/]+\.js$/, (route) => route.abort());
    await page.goto(address);
    // Only the server snapshot says "unknown": still there, React never ran.
    if (!address.startsWith("/no/")) await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "unknown");
    await expectNoViolations(page);
  });

  test(`${name}, once the OS is up`, async ({ page }, info) => {
    await page.goto(address);
    if (address.startsWith("/no/")) await expect(page.getByRole("heading", { name: "404" })).toBeVisible();
    else await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", info.project.name === "phone" ? "phone" : "desktop");
    await expectNoViolations(page);
  });
}

test("the desktop with the Lab's window open, and its picker", async ({ page, isMobile }) => {
  test.skip(isMobile, "the Lab is a desktop window");
  await page.goto("/");
  await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "desktop");
  await page.getByRole("option", { name: "Lab" }).dblclick();
  const lab = page.getByRole("dialog", { name: "Lab" });
  await expect(lab.getByRole("textbox", { name: "Program" })).toHaveValue(/^-- fizzbuzz\.gr/);
  await lab.getByRole("button", { name: "Run" }).click();
  await expect(lab.getByRole("status")).toHaveText("halted, 1,076 steps");
  await expectNoViolations(page);
  await lab.getByRole("button", { name: "fizzbuzz.gr" }).click();
  await expect(page.getByRole("menuitemradio")).toHaveCount(12);
  await expectNoViolations(page);
});

test("the desktop with Bitmap open: a drawing, a corner waiting, and its Edit menu", async ({ page, isMobile }) => {
  test.skip(isMobile, "Bitmap is a desktop window");
  await page.goto("/");
  await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "desktop");
  await page.getByRole("option", { name: "Jelly HD" }).dblclick();
  await page.getByRole("dialog", { name: "Jelly HD" }).getByRole("option", { name: "Bitmap" }).dblclick();
  const bitmap = page.getByRole("dialog", { name: "Bitmap" });
  await expect(bitmap.getByRole("application")).toBeFocused();
  await expectNoViolations(page);
  await bitmap.getByRole("radio", { name: "Box" }).click();
  await bitmap.getByRole("application").focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("Shift+ArrowRight");
  await expect(bitmap.getByRole("status")).toHaveText("first corner: x 64, y 48");
  await expectNoViolations(page);
  await page.getByRole("menubar").getByRole("menuitem", { name: "Edit", exact: true }).click();
  await expect(page.getByRole("menu")).toBeVisible();
  await expectNoViolations(page);
});

test("About with its credits shown", async ({ page, isMobile }) => {
  test.skip(isMobile, "About is the desktop's");
  await page.goto("/");
  await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "desktop");
  await page.getByRole("menubar").getByRole("menuitem", { name: "Jelly-OS", exact: true }).click();
  await page.getByRole("menuitem", { name: "About Jelly-OS" }).click();
  const about = page.getByRole("alertdialog", { name: "Jelly-OS 1.0" });
  await expectNoViolations(page);
  await about.getByRole("button", { name: "Credits" }).click();
  await expect(about.getByText("Built with")).toBeVisible();
  await expectNoViolations(page);
});

test("the desktop with Sectors open: a move made, a disk written, and its picker", async ({ page, isMobile }) => {
  test.skip(isMobile, "Sectors is a desktop window");
  await page.goto("/");
  await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "desktop");
  await page.getByRole("option", { name: "Sectors" }).dblclick();
  const sectors = page.getByRole("dialog", { name: "Sectors" });
  await expect(sectors.locator(".app-info")).toContainText("Disk 1 of 12");
  await expectNoViolations(page);
  await page.keyboard.press("ArrowDown");
  await expect(sectors.getByRole("status")).toHaveText("Row 2, column 1. Free: down, right.");
  await expectNoViolations(page);
  await sectors.getByRole("button", { name: "Disk 1" }).click();
  await expect(page.getByRole("menuitemradio")).toHaveCount(12);
  await expectNoViolations(page);
});

for (const [name, open] of [
  ["the viewer", (page: Page) => page.getByRole("region", { name: /Screenshots/ }).getByRole("button").first().tap()],
  ["the Control Panel's sheet", (page: Page) => page.getByRole("button", { name: "Control Panel" }).tap()],
  ["About sheet", (page: Page) => page.getByRole("button", { name: "Jelly-OS 1.0" }).tap()],
] as const) {
  test(`the phone's ${name}`, async ({ page, isMobile }) => {
    test.skip(!isMobile, "the phone's dialogs");
    await page.goto("/projects/hundo");
    await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "phone");
    await open(page);
    await expect(page.getByRole("dialog")).toBeVisible();
    await expectNoViolations(page);
  });
}

// The contact form in each layout (the phone's page, the desktop's window at the same address), at rest and with a field refused and
// the state shown. /api/contact is stubbed: serve.mjs serves files only.
for (const [name, answer] of [
  ["at rest", null],
  ["with a field refused", { status: 400, json: { ok: false, error: "invalid", fields: ["email"] } }],
  ["with the failure shown", { status: 503, json: { ok: false, error: "unconfigured" } }],
] as const) {
  test(`the contact form ${name}`, async ({ page, isMobile }) => {
    await page.route("**/api/contact", (route) => route.fulfill(answer ?? { json: { ok: true } }));
    await page.goto("/contact");
    const form = isMobile ? page.getByRole("main") : page.getByRole("dialog", { name: "Contact" });
    await expect(form.getByLabel("Name")).toBeVisible();
    if (answer) {
      await form.getByLabel("Name").fill("Ada");
      await form.getByLabel("Email").fill("ada@example.com");
      await form.getByLabel("Message").fill("Hi");
      await form.getByRole("button", { name: "Send" }).click();
      if (answer.json.error === "invalid") await expect(form.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");
      else await expect(form.getByRole("status")).not.toBeEmpty();
    }
    await expectNoViolations(page);
  });
}
