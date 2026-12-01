import { expect, test } from "./fixtures";
import type { Page } from "@playwright/test";

// The desktop's menu bar (app/os/desktop/menubar): every menu and item, the keyboard, and Restart and Shut Down. For computers only.

test.skip(({ isMobile }) => isMobile, "the desktop's menu bar is for computers");

const win = (page: Page, name: string) => page.getByRole("dialog", { name });
const bar = (page: Page, name: string) => page.getByRole("menubar").getByRole("menuitem", { name, exact: true });
const pick = async (page: Page, menu: string, item: string, role: "menuitem" | "menuitemradio" | "menuitemcheckbox" = "menuitem") => {
  await bar(page, menu).click();
  await page.getByRole(role, { name: item, exact: true }).click();
};

async function boot(page: Page, path = "/") {
  await page.goto(path);
  await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "desktop");
}

test("the cat menu: About names the OS, Control Panel opens its window", async ({ page }) => {
  await boot(page);
  await pick(page, "Jelly-OS", "About Jelly-OS");
  const about = page.getByRole("alertdialog", { name: "Jelly-OS 1.0" });
  await expect(about).toContainText("Jellycat Studio");
  await expect(about.getByRole("button", { name: "OK" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(about).toHaveCount(0);
  await pick(page, "Jelly-OS", "Control Panel");
  await expect(win(page, "Control Panel")).toBeVisible();
});

/** The bar's titles, as a reader meets them. */
const titles = (page: Page) => page.getByRole("menubar").getByRole("menuitem").evaluateAll((items) => items.map((each) => each.textContent || each.getAttribute("aria-label")));

test("the bar follows the front window: the Readme at start, the desktop clicked, a folder, any other window", async ({ page }) => {
  await boot(page);
  await expect(win(page, "Readme")).toHaveAttribute("data-active", "true");
  expect(await titles(page)).toEqual(["Jelly-OS", "File", "Edit", "Special", "Window", "EN"]);
  // A click on the bare desktop brings it in front: its own menus, and no window shows its stripes.
  await page.mouse.click(40, 400);
  await expect(win(page, "Readme")).not.toHaveAttribute("data-active");
  expect(await titles(page)).toEqual(["Jelly-OS", "File", "View", "Special", "Window", "EN"]);
  await page.getByRole("option", { name: "Projects" }).dblclick();
  await expect(win(page, "Projects")).toHaveAttribute("data-active", "true");
  expect(await titles(page)).toEqual(["Jelly-OS", "File", "View", "Special", "Window", "EN"]);
  await pick(page, "Jelly-OS", "Control Panel");
  expect(await titles(page)).toEqual(["Jelly-OS", "File", "Special", "Window", "EN"]);
  // A click on the Readme's title bar, right of the windows cascaded over its left (and left of its boxes).
  await win(page, "Readme").locator(".window-bar").click({ position: { x: 600, y: 20 } });
  expect(await titles(page)).toEqual(["Jelly-OS", "File", "Edit", "Special", "Window", "EN"]);
});

test("File: Open and Get Info act on the selection in front, Close Window on the front window", async ({ page }) => {
  await boot(page);
  await page.getByRole("option", { name: "Projects" }).click();
  await bar(page, "File").click();
  await expect(page.getByRole("menu").getByRole("menuitem")).toHaveText(["Open"]);
  await page.getByRole("menuitem", { name: "Open", exact: true }).click();
  await expect(win(page, "Projects")).toBeVisible();

  await win(page, "Projects").getByRole("option", { name: "Web" }).click();
  await pick(page, "File", "Open");
  await expect(win(page, "Web")).toBeVisible();
  await win(page, "Web").getByRole("option", { name: /Hundo/ }).click();
  await pick(page, "File", "Get Info");
  await expect(win(page, "Hundo Info")).toBeVisible();
  await expect(page).toHaveURL(/\/projects\/hundo$/);

  await pick(page, "File", "Close Window");
  await expect(win(page, "Hundo Info")).toHaveCount(0);
  await expect(page).toHaveURL(/\/$/);
});

test("Edit copies the text selected in the Readme, the press on the bar leaving the selection; Select All selects it all", async ({ page }) => {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await boot(page);
  const text = win(page, "Readme").locator(".app-doc");
  // A drag across the lead's second line selects its words, as a visitor's mouse does.
  const line = text.getByText("I design and build web and mobile apps");
  const box = (await line.boundingBox())!;
  await page.mouse.move(box.x + 1, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 1, box.y + box.height / 2, { steps: 8 });
  await page.mouse.up();
  await bar(page, "Edit").click();
  await page.getByRole("menuitem", { name: "Copy", exact: true }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("I design and build web and mobile apps");

  await pick(page, "Edit", "Select All");
  await expect(text).toBeFocused();
  expect(await page.evaluate(() => document.getSelection()?.toString())).toContain("Jellycat Studio");
  await pick(page, "Edit", "Copy");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("max@jellycat.fr");

  // Nothing selected: Copy is dim.
  await page.evaluate(() => document.getSelection()?.removeAllRanges());
  await bar(page, "Edit").click();
  await expect(page.getByRole("menuitem", { name: "Copy", exact: true })).toHaveAttribute("aria-disabled", "true");
});

test("View: Clean Up on the desktop puts moved icons back; a folder's view; Window lists the windows", async ({ page }) => {
  await boot(page);
  const lab = page.getByRole("option", { name: "Lab" });
  const before = (await lab.boundingBox())!;
  await page.mouse.click(40, 400);
  await bar(page, "View").click();
  await expect(page.getByRole("menuitem", { name: "Clean Up" })).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("Escape");
  await lab.dragTo(page.locator("[data-layout]"), { targetPosition: { x: 60, y: 600 } });
  await expect.poll(async () => (await lab.boundingBox())!.x).toBeLessThan(200);
  await page.mouse.click(40, 400);
  await pick(page, "View", "Clean Up");
  await expect.poll(async () => (await lab.boundingBox())!.x).toBe(before.x);

  await page.getByRole("option", { name: "Projects" }).dblclick();
  await pick(page, "View", "by Name", "menuitemradio");
  await expect(win(page, "Projects").getByText("by name")).toBeVisible();
  await pick(page, "View", "by Icon", "menuitemradio");
  await expect(win(page, "Projects").getByText("by icon")).toBeVisible();

  await pick(page, "Jelly-OS", "Control Panel");
  await bar(page, "Window").click();
  await expect(page.getByRole("menuitemradio", { name: "Control Panel" })).toBeChecked();
  await page.getByRole("menuitemradio", { name: "Projects" }).click();
  await expect(win(page, "Projects")).toHaveAttribute("data-active", "true");
});

test("Special: the phosphors, CRT effects and Dither change the page", async ({ page }) => {
  await boot(page);
  const html = page.locator("html");
  await pick(page, "Special", "Amber phosphor", "menuitemradio");
  await expect(html).toHaveAttribute("data-phosphor", "amber");
  await pick(page, "Special", "White phosphor", "menuitemradio");
  await expect(html).toHaveAttribute("data-phosphor", "white");
  await pick(page, "Special", "Green phosphor", "menuitemradio");
  await expect(html).toHaveAttribute("data-phosphor", "green");
  await pick(page, "Special", "CRT effects", "menuitemcheckbox");
  await expect(html).toHaveAttribute("data-scanlines", "false");
  await expect(html).toHaveAttribute("data-glow", "false");
  await pick(page, "Special", "CRT effects", "menuitemcheckbox");
  await expect(html).toHaveAttribute("data-scanlines", "true");
  await pick(page, "Special", "Dither pattern", "menuitemcheckbox");
  await expect(html).toHaveAttribute("data-dither", "false");
});

test("the keyboard opens a menu, Esc closes it, and hover moves between menus", async ({ page }) => {
  await boot(page);
  await bar(page, "File").focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: "Close Window" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);

  await bar(page, "File").click();
  await bar(page, "Special").hover();
  await expect(page.getByRole("menuitem", { name: "Restart" })).toBeVisible();
});

test("Restart closes the windows and boots again", async ({ page }) => {
  await boot(page);
  await pick(page, "Jelly-OS", "Control Panel");
  await pick(page, "Special", "Restart");
  await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "boot");
  // The boot animation plays (e2e/boot.spec.ts has it); any key ends it.
  await page.keyboard.press("Space");
  await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "desktop");
  await expect(win(page, "Control Panel")).toHaveCount(0);
  await expect(win(page, "Readme")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(1);
});

test("Shut Down... asks first, then shows the shut-down screen, and a click restarts", async ({ page }) => {
  await boot(page);
  await pick(page, "Special", "Shut Down...");
  const ask = page.getByRole("alertdialog", { name: "Shut down Jelly-OS?" });
  await ask.getByRole("button", { name: "Cancel" }).click();
  await expect(ask).toHaveCount(0);
  await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "desktop");

  await pick(page, "Special", "Shut Down...");
  await expect(ask.getByRole("button", { name: "Shut Down" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "off");
  await expect(page.getByText("Jelly-OS has shut down.")).toBeVisible();
  await page.getByRole("button", { name: /has shut down/ }).click();
  // The boot animation plays (about 4.3 s from the click, e2e/boot.spec.ts has it): any key ends it.
  await page.keyboard.press("Space");
  await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "desktop");
  await expect(win(page, "Readme")).toBeVisible();
});
