import type { Locator, Page } from "@playwright/test";
import sharp from "sharp";
import { readFile } from "node:fs/promises";
import { expect, test } from "./fixtures";
import { leftovers, setLanguage } from "./i18n-words";

// Bitmap, the paint app (docs/phase-3.md §5, docs/design.md Bitmap): a desktop window opened from Jelly HD, its drawing an SVG with a
// path a row. Drawn with the mouse, the keys and a finger; Undo and New; Save as PNG and Copy; the menus while it is in front; Esc and
// the focus; the drawing kept while the page lasts, nothing stored. Desktop only: the phone has no Bitmap.

test.skip(({ isMobile }) => isMobile, "Bitmap is a desktop window");

const win = (page: Page, name = "Bitmap") => page.getByRole("dialog", { name });
const surfaceOf = (page: Page) => win(page).getByRole("application", { name: "Drawing, 128 by 96" });
const info = (page: Page) => win(page).locator(".app-info");
/** The info line's two sides: the tool and the pattern, and the place. */
const sides = (page: Page) => info(page).locator("span");
const row = (page: Page, y: number) => surfaceOf(page).locator("path").nth(y).getAttribute("d");

async function boot(page: Page) {
  await page.goto("/");
  await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "desktop");
}

async function openBitmap(page: Page) {
  await page.getByRole("option", { name: "Jelly HD" }).dblclick();
  await win(page, "Jelly HD").getByRole("option", { name: "Bitmap" }).dblclick();
  await expect(surfaceOf(page)).toBeVisible();
  return win(page);
}

/** The page's point at the middle of a pixel of the drawing, from the surface's box (its 2px frame, then a whole scale). */
async function pixel(surface: Locator) {
  const box = (await surface.boundingBox())!;
  const scale = (box.width - 4) / 128;
  return (x: number, y: number) => ({ x: box.x + 2 + (x + 0.5) * scale, y: box.y + 2 + (y + 0.5) * scale });
}

async function drag(page: Page, from: { x: number; y: number }, to: { x: number; y: number }) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 6 });
  await page.mouse.up();
}

async function menu(page: Page, title: string, item: string) {
  await page.getByRole("menubar").getByRole("menuitem", { name: title, exact: true }).click();
  await page.getByRole("menu").getByRole("menuitem", { name: item, exact: true }).click();
}

test("opens from Jelly HD, an Application with no icon on the desktop, its code fetched only then, the surface with the focus", async ({ page }) => {
  const scripts: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "script") scripts.push(request.url());
  });
  await boot(page);
  await expect(page.getByRole("listbox", { name: "Desktop" }).getByRole("option", { name: "Bitmap" })).toHaveCount(0);
  expect(scripts.filter((url) => /bitmap/.test(url))).toEqual([]);
  await page.getByRole("option", { name: "Jelly HD" }).dblclick();
  await expect(win(page, "Jelly HD").getByRole("option", { name: "Bitmap" })).toBeVisible();
  await win(page, "Jelly HD").getByRole("option", { name: "Bitmap" }).dblclick();
  const bitmap = win(page);
  await expect(surfaceOf(page)).toBeFocused();
  expect(scripts.filter((url) => /bitmap-window-[\w-]+\.js$/.test(url))).toHaveLength(1);
  await expect(sides(page)).toHaveText(["Pencil, Ink", "x 64, y 48"]);
  await expect(bitmap.getByRole("status")).toHaveText("");
  // At 1280x720 the desktop has the room for 4x.
  expect((await surfaceOf(page).boundingBox())!.width).toBe(516);
  // Opened again (its item reached by the keys, as Bitmap covers Jelly HD), it comes to the front rather than twice.
  await win(page, "Jelly HD").getByRole("option", { name: "Bitmap" }).press("Enter");
  await expect(win(page)).toHaveCount(1);
});

test("draws with the mouse: a stroke, a line, a box and a fill, and says the place under the pointer", async ({ page }) => {
  await boot(page);
  const bitmap = await openBitmap(page);
  const at = await pixel(surfaceOf(page));
  // A fast stroke: two samples far apart leave no gap.
  await page.mouse.move(at(10, 5).x, at(10, 5).y);
  await page.mouse.down();
  await page.mouse.move(at(40, 5).x, at(40, 5).y);
  await page.mouse.up();
  expect(await row(page, 5)).toBe("M10 5h31v1h-31z");
  await expect(info(page)).toContainText("x 40, y 5");

  await bitmap.getByRole("radio", { name: "Line" }).click();
  await drag(page, at(0, 20), at(127, 20));
  expect(await row(page, 20)).toBe("M0 20h128v1h-128z");

  await bitmap.getByRole("radio", { name: "Box" }).click();
  await drag(page, at(30, 30), at(60, 50));
  expect(await row(page, 30)).toBe("M30 30h31v1h-31z");
  expect(await row(page, 40)).toBe("M30 40h1v1h-1zM60 40h1v1h-1z");

  await bitmap.getByRole("radio", { name: "Fill" }).click();
  await bitmap.getByRole("radio", { name: "Stripes" }).click();
  await page.mouse.click(at(45, 44).x, at(45, 44).y);
  // Stripes lays ink on every fourth row, from the bitmap's own top: row 44 is one, 41 isn't.
  expect(await row(page, 44)).toBe("M30 44h31v1h-31z");
  expect(await row(page, 41)).toBe("M30 41h1v1h-1zM60 41h1v1h-1z");
  await expect(info(page)).toContainText("Fill, Stripes");
});

test("draws with the keys alone, read back through the status", async ({ page }) => {
  await boot(page);
  const bitmap = await openBitmap(page);
  const status = bitmap.getByRole("status");
  await page.keyboard.press("ArrowRight");
  await expect(info(page)).toContainText("x 65, y 48");
  await page.keyboard.press("Space");
  await expect(status).toHaveText("x 65, y 48, ink");
  await page.keyboard.press("ArrowRight");
  await expect(status).toHaveText("x 66, y 48, paper");

  // A line, corner to corner: Space sets the first, the arrows move the second, Enter sets it.
  await bitmap.getByRole("radio", { name: "Pencil" }).focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(bitmap.getByRole("radio", { name: "Line" })).toBeChecked();
  await expect(status).toHaveText("Line, Ink");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(surfaceOf(page)).toBeFocused();
  await page.keyboard.press("Space");
  await expect(status).toHaveText("first corner: x 66, y 48");
  await page.keyboard.press("Shift+ArrowRight");
  await page.keyboard.press("Enter");
  await expect(status).toHaveText("x 74, y 48, ink");
  expect(await row(page, 48)).toBe("M65 48h10v1h-10z");

  // Esc drops a waiting corner, and only then closes the window.
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Escape");
  await expect(status).toHaveText("corner dropped");
  expect(await row(page, 49)).toBe("");
  await expect(win(page)).toBeVisible();
});

test("Undo takes a step back, with Ctrl+Z and from Edit; New clears and Undo brings it back", async ({ page }) => {
  await boot(page);
  const bitmap = await openBitmap(page);
  const at = await pixel(surfaceOf(page));
  await bitmap.getByRole("radio", { name: "Fill" }).click();
  await page.mouse.click(at(5, 5).x, at(5, 5).y);
  expect(await row(page, 0)).toBe("M0 0h128v1h-128z");
  await page.keyboard.press("Control+z");
  expect(await row(page, 0)).toBe("");

  // Edit's Undo is dim with nothing to undo.
  await page.getByRole("menubar").getByRole("menuitem", { name: "Edit", exact: true }).click();
  await expect(page.getByRole("menu").getByRole("menuitem", { name: "Undo" })).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("Escape");

  await page.mouse.click(at(5, 5).x, at(5, 5).y);
  await menu(page, "File", "New");
  expect(await row(page, 0)).toBe("");
  // The menu hands the keys back to the drawing.
  await expect(surfaceOf(page)).toBeFocused();
  await menu(page, "Edit", "Undo");
  expect(await row(page, 0)).toBe("M0 0h128v1h-128z");
});

test("Save as PNG downloads bitmap.png, a PNG of 512x384 in the phosphor's paper and ink", async ({ page }) => {
  await boot(page);
  const bitmap = await openBitmap(page);
  const at = await pixel(surfaceOf(page));
  await bitmap.getByRole("radio", { name: "Box" }).click();
  await drag(page, at(0, 0), at(63, 47));
  const downloading = page.waitForEvent("download");
  await menu(page, "File", "Save as PNG...");
  const download = await downloading;
  expect(download.suggestedFilename()).toBe("bitmap.png");
  const png = await readFile((await download.path())!);
  const meta = await sharp(png).metadata();
  expect([meta.format, meta.width, meta.height]).toEqual(["png", 512, 384]);
  const { data } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  // The box's corner is ink, the middle of the drawing paper: green's #031208 and #33ff66.
  expect([...data.subarray(0, 3)]).toEqual([0x03, 0x12, 0x08]);
  const middle = (200 * 512 + 300) * 3;
  expect([...data.subarray(middle, middle + 3)]).toEqual([0x33, 0xff, 0x66]);
});

test("Copy puts the same picture on the clipboard", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await boot(page);
  await openBitmap(page);
  await menu(page, "Edit", "Copy");
  // The picture is encoded after the click: the clipboard holds it a moment later.
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const [item] = await navigator.clipboard.read();
        if (!item?.types.includes("image/png")) return item?.types ?? [];
        const blob = await item.getType("image/png");
        const image = await createImageBitmap(blob);
        return { type: blob.type, width: image.width, height: image.height };
      }),
    )
    .toEqual({ type: "image/png", width: 512, height: 384 });
  await expect(win(page).getByRole("status")).toHaveText("");
});

test("its menus are there while it is in front, and not elsewhere", async ({ page }) => {
  await boot(page);
  await openBitmap(page);
  const bar = page.getByRole("menubar");
  /** A menu's items, read once it has opened, then the menu closed again. */
  const lines = async (title: string) => {
    await bar.getByRole("menuitem", { name: title, exact: true }).click();
    await page.getByRole("menu").getByRole("menuitem").first().waitFor();
    const items = await page.getByRole("menu").getByRole("menuitem").allTextContents();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
    return items;
  };
  expect(await lines("File")).toEqual(["New", "Save as PNG...", "Close Window"]);
  expect(await lines("Edit")).toEqual(["Undo", "Copy"]);
  // The Readme in front (from the Window menu): its own Edit, and no New.
  await bar.getByRole("menuitem", { name: "Window", exact: true }).click();
  await page.getByRole("menu").getByRole("menuitemradio", { name: "Readme", exact: true }).click();
  expect(await lines("File")).toEqual(["Close Window"]);
  expect(await lines("Edit")).toEqual(["Copy", "Select All"]);
});

test("Esc closes it and the focus goes back to Jelly HD's item; the drawing is there when it opens again, gone after a reload", async ({ page }) => {
  await boot(page);
  const bitmap = await openBitmap(page);
  const at = await pixel(surfaceOf(page));
  await bitmap.getByRole("radio", { name: "Fill" }).click();
  await page.mouse.click(at(5, 5).x, at(5, 5).y);
  await surfaceOf(page).focus();
  await page.keyboard.press("Escape");
  await expect(win(page)).toHaveCount(0);
  await expect(win(page, "Jelly HD").getByRole("option", { name: "Bitmap" })).toBeFocused();
  await page.keyboard.press("Enter");
  expect(await row(page, 0)).toBe("M0 0h128v1h-128z");
  await expect(info(page)).toContainText("Fill, Ink");
  // Nothing was stored: a reload starts on paper.
  const stored = await page.evaluate(() => ({ local: Object.keys(localStorage), session: Object.keys(sessionStorage) }));
  expect(stored.local.filter((key) => !/^jelly-os:settings$/.test(key))).toEqual([]);
  expect(stored.session.filter((key) => /bitmap/i.test(key))).toEqual([]);
  await page.reload();
  await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "desktop");
  await openBitmap(page);
  expect(await row(page, 0)).toBe("");
});

test("draws at 3x on the smallest desktop", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 520 });
  await boot(page);
  await openBitmap(page);
  expect((await surfaceOf(page).boundingBox())!.width).toBe(388);
  const bitmap = win(page);
  // The whole window is on the desktop, its tools' column with it.
  const box = (await bitmap.boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(520);
  await expect(bitmap.getByRole("radio", { name: "Stripes" })).toBeInViewport();
});

test.describe("on a tablet", () => {
  test.use({ viewport: { width: 1024, height: 768 }, hasTouch: true });

  test("a finger draws: a tap lays a pixel, a tap fills, a drag strokes", async ({ page }) => {
    await boot(page);
    const bitmap = await openBitmap(page);
    const at = await pixel(surfaceOf(page));
    // The pointer, touch and click events the page sees, so a tap that doesn't pick its tool or pattern says what did arrive.
    await page.evaluate(() => {
      const seen: string[] = [];
      Object.assign(window, { seen });
      for (const type of ["pointerdown", "pointerup", "pointercancel", "touchstart", "touchend", "touchcancel", "click"])
        document.addEventListener(type, (event) => seen.push(`${type} on ${(event.target as Element).closest('[role="radio"], [role="application"]')?.getAttribute("aria-label") ?? (event.target as Element).textContent?.trim() ?? "?"}`), true);
    });
    const pick = async (name: string) => {
      const radio = bitmap.getByRole("radio", { name, exact: true });
      await radio.tap();
      try {
        await expect(radio).toBeChecked();
      } catch (error) {
        const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen.slice(-8).join(", "));
        throw new Error(`the tap on ${name} didn't pick it; the page last saw: ${seen}`, { cause: error });
      }
    };

    await page.touchscreen.tap(at(20, 10).x, at(20, 10).y);
    expect(await row(page, 10)).toBe("M20 10h1v1h-1z");
    await pick("Fill");
    await pick("Stripes");
    await page.touchscreen.tap(at(100, 80).x, at(100, 80).y);
    // Stripes lay ink on every fourth row from the top: row 80 is one, row 30 isn't.
    expect(await row(page, 80)).toBe("M0 80h128v1h-128z");
    expect(await row(page, 30)).toBe("");

    // A drag with a finger draws rather than scrolling (touch-action: none). It comes last: on CI's Linux Chrome (run 46767036781) a
    // tap on Fill right after it didn't select Fill (Pencil stayed checked, the next tap picked its pattern, and the surface then drew
    // with the pencil, so the stroke had ended). Why is not known; macOS's Chrome never did it in 48 runs. That a drag ends as one
    // step is checked with the keys instead: Undo does nothing while a stroke is still going.
    await pick("Pencil");
    await pick("Ink");
    const cdp = await page.context().newCDPSession(page);
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", point?: { x: number; y: number }) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: point ? [{ x: point.x, y: point.y }] : [] });
    await touch("touchStart", at(10, 30));
    for (const x of [14, 22, 30, 38, 46, 50]) await touch("touchMove", at(x, 30));
    await touch("touchEnd");
    expect(await row(page, 30)).toBe("M10 30h41v1h-41z");
    await surfaceOf(page).focus();
    await page.keyboard.press("Control+z");
    expect(await row(page, 30)).toBe("");
    expect(await row(page, 80)).toBe("M0 80h128v1h-128z");
  });
});

test("a Bitmap whose code could not be loaded says so, and the next window tries again", async ({ page }) => {
  let refusing = true;
  await page.route("**/assets/bitmap-window-*.js", async (route) => {
    if (refusing) await route.abort();
    else await route.continue();
  });
  await boot(page);
  await page.getByRole("option", { name: "Jelly HD" }).dblclick();
  await win(page, "Jelly HD").getByRole("option", { name: "Bitmap" }).dblclick();
  await expect(win(page).getByText("could not load Bitmap")).toBeVisible();
  refusing = false;
  await win(page).getByRole("button", { name: "Close" }).click();
  await win(page, "Jelly HD").getByRole("option", { name: "Bitmap" }).dblclick();
  await expect(surfaceOf(page)).toBeVisible();
});

test("in French, every word is French", async ({ page, context }) => {
  await setLanguage(context, "fr");
  await boot(page);
  await page.getByRole("option", { name: "Jelly HD" }).dblclick();
  await win(page, "Jelly HD").getByRole("option", { name: "Bitmap" }).dblclick();
  const bitmap = win(page);
  const surface = bitmap.getByRole("application", { name: "Dessin, 128 sur 96" });
  await expect(surface).toBeFocused();
  await expect(bitmap.locator(".app-info span")).toHaveText(["Crayon, Encre", "x 64, y 48"]);
  await page.keyboard.press("Space");
  await expect(bitmap.getByRole("status")).toHaveText("x 64, y 48, encre");
  await bitmap.getByRole("radio", { name: "Ligne" }).click();
  await surface.focus();
  await page.keyboard.press("Space");
  await expect(bitmap.getByRole("status")).toHaveText("premier coin : x 64, y 48");
  expect(await leftovers(page, "fr")).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(bitmap.getByRole("status")).toHaveText("coin abandonné");
  await page.getByRole("menubar").getByRole("menuitem", { name: "Fichier", exact: true }).click();
  await expect(page.getByRole("menu").getByRole("menuitem")).toHaveText(["Nouveau", "Enregistrer en PNG...", "Fermer la fenêtre"]);
  expect(await leftovers(page, "fr")).toEqual([]);
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("menu").getByRole("menuitem")).toHaveText(["Annuler", "Copier"]);
  expect(await leftovers(page, "fr")).toEqual([]);
});
