import { expect, test } from "./fixtures";
import type { Page } from "@playwright/test";
import { HOST } from "../app/core/legal";

// The legal notice on both layouts, against the production build: on the desktop the cat menu's item and the address open its window;
// on the phone every page's footer links to its page. The words are app/core/legal.ts's, tested there; each language's notice alone
// on its page is e2e/i18n-legal.spec.ts's.

const layout = (page: Page) => page.locator("[data-layout]");

test("the desktop: the cat menu opens the window, its notice in the page's language, and Esc closes it", async ({ page, isMobile }) => {
  test.skip(isMobile, "the cat menu is the desktop's");
  await page.goto("/");
  await expect(layout(page)).toHaveAttribute("data-layout", "desktop");
  await page.getByRole("menubar").getByRole("menuitem", { name: "Jelly-OS", exact: true }).click();
  await page.getByRole("menuitem", { name: "Legal notice", exact: true }).click();
  const legal = page.getByRole("dialog", { name: "Legal notice" });
  await expect(legal).toBeVisible();
  await expect(legal.getByRole("heading", { level: 2 })).toHaveText(["Legal notice"]);
  await expect(legal.getByRole("heading", { level: 3 }).first()).toHaveText("Publisher");
  await expect(legal.locator(".app-doc")).toBeFocused();
  // The menu leaves the address where it was.
  expect(new URL(page.url()).pathname).toBe("/");
  await page.keyboard.press("Escape");
  await expect(legal).toHaveCount(0);
});

test("the desktop: /legal-notice opens the window over the Readme, and closing it goes back to /", async ({ page, isMobile }) => {
  test.skip(isMobile, "the window is the desktop's");
  await page.goto("/legal-notice");
  await expect(layout(page)).toHaveAttribute("data-layout", "desktop");
  await expect(page.getByRole("dialog", { name: "Readme" })).toBeVisible();
  const legal = page.getByRole("dialog", { name: "Legal notice" });
  await expect(legal).toBeVisible();
  await legal.getByRole("button", { name: "Close" }).click();
  await expect(legal).toHaveCount(0);
  await expect(page).toHaveURL(/\/$/);
});

test("the desktop's Terminal: cat prints ~/legal-notice.txt", async ({ page, isMobile }) => {
  test.skip(isMobile, "the Terminal is the desktop's");
  await page.goto("/");
  await expect(layout(page)).toHaveAttribute("data-layout", "desktop");
  await page.getByRole("option", { name: "Terminal", exact: true }).dblclick();
  const terminal = page.getByRole("dialog", { name: "Terminal" });
  await terminal.getByLabel("Terminal input").fill("cat legal-notice.txt");
  await terminal.getByLabel("Terminal input").press("Enter");
  await expect(terminal.getByRole("log")).toContainText("# Legal notice");
  await expect(terminal.getByRole("log")).toContainText("## Publisher");
  await expect(terminal.getByRole("log")).not.toContainText("Mentions légales");
});

// The notice (an address and a phone, the day there is a business) comes to a phone with its own page alone: the scripts every other
// page loads hold none of its words, in either language.
for (const address of ["/", "/projects/hundo", "/contact", "/no/such/page"]) {
  test(`the phone: ${address} loads none of the notices' words`, async ({ page, isMobile }) => {
    test.skip(!isMobile, "the desktop loads them with its window and its shell");
    const scripts: Promise<string>[] = [];
    page.on("response", (response) => {
      if (response.request().resourceType() === "script") scripts.push(response.text());
    });
    await page.goto(address);
    await page.waitForLoadState("networkidle");
    const bodies = await Promise.all(scripts);
    expect(bodies.length).toBeGreaterThan(0);
    for (const body of bodies) {
      expect(body).not.toContain(HOST.street);
      expect(body).not.toContain("titre non professionnel");
      expect(body).not.toContain("non-professional basis");
    }
  });
}

test("the phone: the footer links to the page, which shows the notice in the pane", async ({ page, isMobile }) => {
  test.skip(!isMobile, "the footer is the phone's");
  await page.goto("/");
  await expect(layout(page)).toHaveAttribute("data-layout", "phone");
  await page.getByRole("contentinfo").getByRole("link", { name: "Legal notice" }).click();
  await expect(page).toHaveURL(/\/legal-notice$/);
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText("Legal notice");
  await expect(main.getByRole("heading", { level: 2 })).toHaveText(["Legal notice"]);
  await expect(main.locator(".ph-pane .ph-pt")).toHaveText("~/legal-notice.txt");
  await expect(page).toHaveTitle("Legal notice · Jellycat Studio");
});
