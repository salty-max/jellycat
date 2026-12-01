import type { BrowserContext, Page } from "@playwright/test";
import { SETTINGS_KEY, SETTINGS_VERSION } from "../app/core/settings";
import { SOLUTIONS } from "../app/game/solutions";
import { audioContexts, countAudioContexts } from "./audio";
import { expect, test } from "./fixtures";
import { leftovers, setLanguage } from "./i18n-words";

// Sectors (docs/phase-3.md, G2): a desktop window that builds Sectors' Gero program on gero.wasm when it opens and plays it with the
// arrows, a click or a tap. Desktop only: the phone has no game (nothing here runs on the phone project).

test.skip(({ isMobile }) => isMobile, "Sectors is a desktop window");

const win = (page: Page, name = "Sectors") => page.getByRole("dialog", { name });
const info = (page: Page) => win(page).locator(".app-info");
const STEPS: Record<string, string> = { U: "ArrowUp", D: "ArrowDown", L: "ArrowLeft", R: "ArrowRight" };

async function boot(page: Page) {
  await page.goto("/");
  await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "desktop");
}

async function openSectors(page: Page) {
  await page.getByRole("option", { name: "Sectors" }).dblclick();
  const sectors = win(page);
  await expect(sectors).toBeVisible();
  // The program arrives with the window: the info line says the disk once it has run.
  await expect(info(page)).toContainText("Disk 1 of 12");
  return sectors;
}

/** Disk 1's moves, the letters a key each. */
const keys = (moves: string) => [...moves].map((letter) => STEPS[letter]!);

/** The point on the page where a sector's middle character is, for the disk open (its position on the 40 by 14 screen). */
async function sectorPoint(page: Page, col: number, row: number, disk: { left: number; top: number }) {
  const box = (await win(page).locator(".game-rows").boundingBox())!;
  return {
    x: box.x + ((disk.left + col * 4 + 1 + 0.5) * box.width) / 40,
    y: box.y + ((disk.top + row * 2 + 0.5) * box.height) / 14,
  };
}

/** Disk 1 is 5x4 at screen column 10, row 3: where each move of its stored stroke goes, as a sector. */
function path(moves: string, start = { col: 0, row: 0 }) {
  const steps: { col: number; row: number }[] = [];
  let { col, row } = start;
  for (const letter of moves) {
    if (letter === "U") row--;
    if (letter === "D") row++;
    if (letter === "L") col--;
    if (letter === "R") col++;
    steps.push({ col, row });
  }
  return steps;
}
const DISK_1 = { left: 10, top: 3 };

test("opens from its icon, with the program's screen, the focus on it and nothing announced", async ({ page }) => {
  await boot(page);
  const sectors = await openSectors(page);
  await expect(info(page)).toContainText("1 of 19 written");
  await expect(sectors.getByRole("group", { name: "Screen" })).toBeFocused();
  await expect(sectors.locator(".game-rows")).toContainText("[@]");
  await expect(sectors.locator(".game-rows")).toHaveAttribute("aria-hidden", "true");
  await expect(sectors.getByRole("status")).toHaveText("");
  // Opened again, it comes to the front rather than twice.
  await page.getByRole("option", { name: "Sectors" }).dblclick();
  await expect(win(page)).toHaveCount(1);
});

test("opens from Jelly HD", async ({ page }) => {
  await boot(page);
  await page.getByRole("option", { name: "Jelly HD" }).dblclick();
  const hd = win(page, "Jelly HD");
  await hd.getByRole("option", { name: "Sectors" }).dblclick();
  await expect(info(page)).toContainText("Disk 1 of 12");
});

test("opens and closes from the keyboard, and the focus returns to the icon", async ({ page }) => {
  await boot(page);
  const icon = page.getByRole("option", { name: "Sectors" });
  await icon.focus();
  await page.keyboard.press("Enter");
  await expect(info(page)).toContainText("Disk 1 of 12");
  await expect(win(page).getByRole("group", { name: "Screen" })).toBeFocused();
  // Tab leaves the screen: the picker, Undo, Start over, then the window's own controls.
  await page.keyboard.press("Tab");
  await expect(win(page).getByRole("button", { name: "Disk 1" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(win(page).getByRole("button", { name: "Undo" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(win(page).getByRole("button", { name: "Start over" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(win(page)).toHaveCount(0);
  await expect(icon).toBeFocused();
});

test("disk 1 played to the end with the arrows: a status after each move, Undo, Start over, and Enter for the next disk", async ({ page }) => {
  await boot(page);
  const sectors = await openSectors(page);
  const status = sectors.getByRole("status");
  await page.keyboard.press("ArrowDown");
  await expect(status).toHaveText("Row 2, column 1. Free: down, right.");
  await expect(info(page)).toContainText("2 of 19 written");
  // A refused move: into the disk's edge.
  await page.keyboard.press("ArrowLeft");
  await expect(status).toHaveText("Row 2, column 1. Free: down, right.");
  await page.keyboard.press("Backspace");
  await expect(info(page)).toContainText("1 of 19 written");
  await sectors.getByRole("button", { name: "Undo" }).click();
  await expect(info(page)).toContainText("1 of 19 written");
  for (const key of keys("DDDR")) await page.keyboard.press(key);
  await expect(info(page)).toContainText("5 of 19 written");
  await sectors.getByRole("button", { name: "Start over" }).click();
  await expect(info(page)).toContainText("1 of 19 written");
  // The stored stroke: disk 1, written.
  for (const key of keys(SOLUTIONS[0]!)) await page.keyboard.press(key);
  await expect(status).toHaveText("Disk written.");
  await expect(info(page)).toContainText("19 of 19 written");
  await page.keyboard.press("Enter");
  await expect(info(page)).toContainText("Disk 2 of 12");
});

test("the picker opens another disk with the keyboard, the open one marked, and the arrows play it at once", async ({ page }) => {
  await boot(page);
  const sectors = await openSectors(page);
  await sectors.getByRole("button", { name: "Disk 1" }).click();
  await expect(page.getByRole("menuitemradio")).toHaveCount(12);
  await expect(page.getByRole("menuitemradio", { name: "Disk 1", exact: true })).toHaveAttribute("aria-checked", "true");
  await page.getByRole("menuitemradio", { name: "Disk 3", exact: true }).click();
  await expect(info(page)).toContainText("Disk 3 of 12");
  await expect(sectors.getByRole("group", { name: "Screen" })).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(sectors.getByRole("status")).toHaveText(/^Row 2, column 2\. Free: /);
  // Esc in the menu closes the menu only.
  await sectors.getByRole("button", { name: "Disk 3" }).click();
  await expect(page.getByRole("menu")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(win(page)).toHaveCount(1);
});

test("disk 1 played again with clicks, a sector at a time", async ({ page }) => {
  await boot(page);
  const sectors = await openSectors(page);
  for (const { col, row } of path(SOLUTIONS[0]!)) {
    const { x, y } = await sectorPoint(page, col, row, DISK_1);
    await page.mouse.click(x, y);
  }
  await expect(sectors.getByRole("status")).toHaveText("Disk written.");
  await expect(info(page)).toContainText("19 of 19 written");
});

test.describe("at a tablet's size, touch", () => {
  test.use({ viewport: { width: 1024, height: 768 }, hasTouch: true });

  test("disk 1 played with taps", async ({ page }) => {
    await boot(page);
    const sectors = await openSectors(page);
    for (const { col, row } of path(SOLUTIONS[0]!)) {
      const { x, y } = await sectorPoint(page, col, row, DISK_1);
      await page.touchscreen.tap(x, y);
    }
    await expect(sectors.getByRole("status")).toHaveText("Disk written.");
  });
});

test("says its status and buttons in French, and finds nothing of English", async ({ page, context }) => {
  await setLanguage(context, "fr");
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await page.getByRole("option", { name: "Secteurs" }).dblclick();
  const sectors = win(page, "Secteurs");
  await expect(sectors.locator(".app-info")).toContainText("Disque 1 sur 12");
  await expect(sectors.locator(".app-info")).toContainText("1 écrit sur 19");
  await page.keyboard.press("ArrowDown");
  await expect(sectors.getByRole("status")).toHaveText(/^Ligne 2, colonne 1\.\sLibres\s: bas, droite\.$/);
  await expect(sectors.getByRole("button", { name: "Annuler" })).toBeVisible();
  await expect(sectors.getByRole("button", { name: "Recommencer" })).toBeVisible();
  await sectors.getByRole("button", { name: "Disque 1" }).click();
  await expect(page.getByRole("menuitemradio")).toHaveCount(12);
  await page.keyboard.press("Escape");
  await expect(sectors.getByRole("button", { name: "Disque 1" })).toBeFocused();
  await sectors.getByRole("group", { name: "Écran" }).focus();
  for (const key of keys(SOLUTIONS[0]!.slice(1))) await page.keyboard.press(key);
  await expect(sectors.getByRole("status")).toHaveText("Disque écrit.");
  expect(await leftovers(page, "fr")).toEqual([]);
});

test("makes no AudioContext before a gesture, and plays its cues after one", async ({ page }) => {
  await countAudioContexts(page);
  // The oscillators the page's cues make, counted from before its code runs.
  await page.addInitScript(() => {
    const w = window as unknown as { oscillators: number };
    w.oscillators = 0;
    const make = BaseAudioContext.prototype.createOscillator;
    BaseAudioContext.prototype.createOscillator = function (this: BaseAudioContext) {
      w.oscillators++;
      return make.call(this);
    };
  });
  const oscillators = () => page.evaluate(() => (window as unknown as { oscillators: number }).oscillators);
  await boot(page);
  await page.waitForTimeout(500);
  expect(await audioContexts(page)).toBe(0);
  // The click that opens the window is the gesture that makes the context; the window itself makes none.
  await openSectors(page);
  await expect.poll(() => audioContexts(page)).toBe(1);
  await page.waitForTimeout(500);
  const before = await oscillators();
  await page.keyboard.press("ArrowDown");
  await expect(win(page).getByRole("status")).toHaveText(/^Row 2/);
  await expect.poll(oscillators).toBeGreaterThan(before);
  expect(await audioContexts(page)).toBe(1);
});

// A visitor who moved their icons before Sectors shipped saved the other seven: they stay where they put them.
async function saveLayout(context: BrowserContext, cells: Record<string, { col: number; row: number }>) {
  await context.addInitScript(
    ({ key, version, icons }) => localStorage.setItem(key, JSON.stringify({ state: { icons }, version })),
    { key: SETTINGS_KEY, version: SETTINGS_VERSION, icons: cells },
  );
}

test("a saved layout from before the icon is kept, Sectors on a free cell", async ({ page, context }) => {
  const saved = {
    hd: { col: 3, row: 0 },
    projects: { col: 3, row: 1 },
    readme: { col: 3, row: 2 },
    terminal: { col: 4, row: 0 },
    lab: { col: 4, row: 1 },
    contact: { col: 4, row: 2 },
    trash: { col: 0, row: 5 },
  };
  await saveLayout(context, saved);
  await page.setViewportSize({ width: 1280, height: 800 });
  await boot(page);
  const desk = (await page.locator(".window-layer").boundingBox())!;
  const cellOf = async (name: string) => {
    const box = (await page.getByRole("option", { name }).boundingBox())!;
    return { col: (desk.x + desk.width - (box.x + box.width)) / 128, row: (box.y - desk.y) / 112 };
  };
  const names: Record<string, string> = { hd: "Jelly HD", projects: "Projects", readme: "Readme", terminal: "Terminal", lab: "Lab", contact: "Contact", trash: "Trash" };
  for (const [id, cell] of Object.entries(saved)) expect(await cellOf(names[id]!), id).toEqual(cell);
  // Its default cell, the second of the second column, is free here.
  expect(await cellOf("Sectors")).toEqual({ col: 1, row: 1 });
  // A move is saved whole, Sectors among them.
  await page.getByRole("option", { name: "Lab" }).focus();
  await page.keyboard.press("Shift+ArrowRight");
  const kept = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).state.icons, SETTINGS_KEY);
  expect(Object.keys(kept).sort()).toEqual([...Object.keys(saved), "sectors"].sort());
  expect(kept.hd).toEqual(saved.hd);
});

test("the smallest desktop (768x520) holds the eight icons in two columns", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 520 });
  await boot(page);
  const desk = (await page.locator(".window-layer").boundingBox())!;
  const cells = new Set<string>();
  for (const item of await page.locator(".desk-icon").all()) {
    const box = (await item.boundingBox())!;
    cells.add(`${(desk.x + desk.width - (box.x + box.width)) / 128},${(box.y - desk.y) / 112}`);
  }
  expect(cells.size).toBe(8);
  expect(Math.max(...[...cells].map((cell) => Number(cell.split(",")[0])))).toBe(1);
  await expect(page.getByRole("option", { name: "Sectors" })).toBeVisible();
});
