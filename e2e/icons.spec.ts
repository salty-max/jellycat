import { expect, test } from "./fixtures";
import type { Page } from "@playwright/test";

// The desktop's icons on their grid (app/os/desktop/surface, docs/design.md Desktop): dragged by a mouse or a finger, snapped to a
// cell, never two on one, saved with the settings and drawn again on the next visit, moved by Shift and the arrows, and the default
// layout on a desktop too small for a saved cell.

test.skip(({ isMobile }) => isMobile, "the desktop's icons are for computers");

const KEY = "jelly-os:settings";
const icon = (page: Page, name: string) => page.getByRole("listbox", { name: "Desktop" }).getByRole("option", { name, exact: true });

async function boot(page: Page) {
  await page.goto("/");
  await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "desktop");
}

/** An icon's cell, read from where it stands: its column from the desktop's right edge, its row from the top. */
async function cellOf(page: Page, name: string) {
  const desk = (await page.locator(".window-layer").boundingBox())!;
  const box = (await icon(page, name).boundingBox())!;
  return { col: Math.round((desk.x + desk.width - (box.x + box.width)) / 128), row: Math.round((box.y - desk.y) / 112) };
}

/** A mouse press on an icon's middle, moved by (dx, dy) in steps, and let go. */
async function drag(page: Page, name: string, dx: number, dy: number) {
  const box = (await icon(page, name).boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + 30];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, { steps: 12 });
  return { x: x + dx, y: y + dy };
}

test("a mouse drags an icon: a copy follows over the windows, it snaps to the cell let go on, and comes back after a reload", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await boot(page);
  expect(await cellOf(page, "Lab")).toEqual({ col: 0, row: 4 });
  // Over the Readme's window, held: the copy is drawn over it, the icon still in its cell.
  await drag(page, "Lab", -700, -150);
  const ghost = page.locator(".desk-icon-ghost");
  await expect(ghost).toBeVisible();
  // Drawn after the windows' layer, and so over it (it takes no clicks, so it is never what a point hits).
  expect(await ghost.evaluate((element) => element.previousElementSibling?.classList.contains("window-layer"))).toBe(true);
  const held = (await ghost.boundingBox())!;
  const readme = (await page.getByRole("dialog", { name: "Readme" }).boundingBox())!;
  expect(held.x).toBeGreaterThan(readme.x);
  expect(held.x + held.width).toBeLessThan(readme.x + readme.width);
  expect(await cellOf(page, "Lab")).toEqual({ col: 0, row: 4 });
  // On, past the Readme, to the desktop at its left, and let go: the cell under the icon's middle, the leftmost column's fourth.
  await page.mouse.move(60, 400, { steps: 6 });
  await page.mouse.up();
  await expect(ghost).toHaveCount(0);
  await expect.poll(() => cellOf(page, "Lab")).toEqual({ col: 9, row: 3 });
  await expect(icon(page, "Lab")).toHaveAttribute("aria-selected", "true");
  // Released, not clicked: nothing opened.
  await expect(page.getByRole("dialog", { name: "Lab" })).toHaveCount(0);
  const stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), KEY);
  expect(stored).toMatchObject({ version: 2, state: { icons: { lab: { col: 9, row: 3 }, hd: { col: 0, row: 0 } } } });

  await page.reload();
  await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "desktop");
  expect(await cellOf(page, "Lab")).toEqual({ col: 9, row: 3 });
});

test("let go over a window, an icon goes back to its cell", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await boot(page);
  await drag(page, "Lab", -700, -150);
  await page.mouse.up();
  await expect(page.locator(".desk-icon-ghost")).toHaveCount(0);
  expect(await cellOf(page, "Lab")).toEqual({ col: 0, row: 4 });
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "null")?.state?.icons ?? null, KEY)).toBeNull();
});

test("a drop on a taken cell goes to the nearest free one: two icons never share a cell", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await boot(page);
  // Trash (0,5) let go on Readme (0,2): the nearest free cell is the one across, (1,2).
  const to = await cellOf(page, "Readme");
  expect(to).toEqual({ col: 0, row: 2 });
  await drag(page, "Trash", 0, -3 * 112);
  await page.mouse.up();
  await expect.poll(() => cellOf(page, "Trash")).toEqual({ col: 1, row: 2 });
  expect(await cellOf(page, "Readme")).toEqual({ col: 0, row: 2 });
  const cells = await Promise.all(["Jelly HD", "Projects", "Readme", "Terminal", "Lab", "Contact", "Trash"].map((name) => cellOf(page, name)));
  expect(new Set(cells.map(({ col, row }) => `${col},${row}`)).size).toBe(7);
});

test("a finger drags an icon too, and the page doesn't scroll", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await boot(page);
  const box = (await icon(page, "Contact").boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + 30];
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  for (let step = 1; step <= 10; step++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x - 10 * step, y: y + 42 * step }] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  // 100px left and 420px down of Contact's middle (1,0), right of the Readme: the next column's fifth cell.
  await expect.poll(() => cellOf(page, "Contact")).toEqual({ col: 2, row: 4 });
  expect(await page.evaluate(() => [window.scrollX, window.scrollY])).toEqual([0, 0]);
});

test("Shift and the arrows move the focused icon a cell, saved like a drag", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await boot(page);
  await icon(page, "Terminal").focus();
  await page.keyboard.press("Shift+ArrowLeft");
  await page.keyboard.press("Shift+ArrowLeft");
  await page.keyboard.press("Shift+ArrowDown");
  expect(await cellOf(page, "Terminal")).toEqual({ col: 2, row: 4 });
  await expect(icon(page, "Terminal")).toBeFocused();
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).state.icons.terminal, KEY)).toEqual({ col: 2, row: 4 });
  // Enter still opens it.
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Terminal" })).toBeVisible();
});

test("a desktop too small for a saved cell shows the default layout, and a wider one the saved layout again", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await boot(page);
  // Let go left of the Readme, in the leftmost column.
  await drag(page, "Jelly HD", -1130, 0);
  await page.mouse.up();
  await expect.poll(() => cellOf(page, "Jelly HD")).toEqual({ col: 9, row: 0 });
  // 1024 wide holds eight columns: column 9 isn't there.
  await page.setViewportSize({ width: 1024, height: 800 });
  await expect.poll(() => cellOf(page, "Jelly HD")).toEqual({ col: 0, row: 0 });
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect.poll(() => cellOf(page, "Jelly HD")).toEqual({ col: 9, row: 0 });
});
