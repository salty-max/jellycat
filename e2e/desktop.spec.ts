import { expect, test } from "./fixtures";
import type { Page } from "@playwright/test";
import { commonText } from "../app/i18n/common";

// The desktop's apps (app/os/desktop/apps): the folders, a project's Info window and its README, the Control Panel and the Terminal,
// and the address that follows them. The desktop is for computers: the phone project skips these.

test.skip(({ isMobile }) => isMobile, "the desktop's windows are for computers");

const window = (page: Page, name: string) => page.getByRole("dialog", { name });

async function boot(page: Page, path = "/") {
  await page.goto(path);
  await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "desktop");
}

test("a project opens from the icons, at its address, and back and forward follow it", async ({ page }) => {
  await boot(page);
  await page.getByRole("option", { name: "Projects" }).dblclick();
  await expect(window(page, "Projects")).toBeVisible();
  await expect(window(page, "Projects").getByText("4 items")).toBeVisible();

  await window(page, "Projects").getByRole("option", { name: "Web" }).dblclick();
  await window(page, "Web").getByRole("option", { name: /Hundo/ }).dblclick();
  await expect(window(page, "Hundo Info")).toBeVisible();
  await expect(page).toHaveURL(/\/projects\/hundo$/);
  await expect(window(page, "Projects")).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(window(page, "Hundo Info")).toHaveCount(0);
  await expect(window(page, "Projects")).toBeVisible();

  await page.goForward();
  await expect(window(page, "Hundo Info")).toBeVisible();
  await expect(page).toHaveURL(/\/projects\/hundo$/);
});

test("the project's address opens its Info window over the Readme, and closing it goes back to the desktop", async ({ page }) => {
  await boot(page, "/projects/hundo");
  const info = window(page, "Hundo Info");
  await expect(info).toBeVisible();
  await expect(window(page, "Readme")).toBeVisible();
  for (const label of ["Stack", "Link", "Source", "Screenshots"]) await expect(info.getByText(label, { exact: true })).toBeVisible();

  await info.getByRole("button", { name: "Close" }).click();
  await expect(info).toHaveCount(0);
  await expect(page).toHaveURL(/\/$/);
});

test("Open Readme opens the README in a window that scrolls, and Esc closes it", async ({ page }) => {
  await boot(page, "/projects/hundo");
  await window(page, "Hundo Info").getByRole("button", { name: "Open Readme" }).click();
  const readme = window(page, "Hundo Readme");
  await expect(readme.getByRole("heading", { name: "Hundo" })).toBeVisible();
  const doc = readme.locator(".app-doc");
  await expect(doc).toBeFocused();
  expect(await doc.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
  // Opened again while open (the Info window's button, by the keyboard: the Readme may cover it), it comes forward with its text
  // focused again.
  await window(page, "Hundo Info").getByRole("button", { name: "Open Readme" }).focus();
  await page.keyboard.press("Enter");
  await expect(doc).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(readme).toHaveCount(0);
});

test("the Control Panel changes the phosphor and the effects", async ({ page }) => {
  await boot(page);
  await page.getByRole("option", { name: "Jelly HD" }).dblclick();
  await window(page, "Jelly HD").getByRole("option", { name: "Control Panel" }).dblclick();
  const panel = window(page, "Control Panel");
  await panel.getByRole("radio", { name: "Amber" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-phosphor", "amber");
  await panel.getByRole("checkbox", { name: "Scanlines" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-scanlines", "false");
  await panel.getByRole("radio", { name: "Green" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-phosphor", "green");
});

test("the Terminal runs ls, and less opens a README's window", async ({ page }) => {
  await boot(page);
  await page.getByRole("option", { name: "Terminal" }).dblclick();
  const terminal = window(page, "Terminal");
  const input = terminal.getByLabel("Terminal input");
  await input.fill("ls");
  await input.press("Enter");
  await expect(terminal.getByRole("button", { name: /^projects/ })).toBeVisible();

  await input.fill("less ~/projects/web/hundo/README");
  await input.press("Enter");
  await expect(window(page, "Hundo Readme")).toBeVisible();
  await expect(terminal.getByText("opened Hundo Readme")).toBeVisible();
});

test("gero in the Terminal opens the Lab, and gero run runs a program there", async ({ page }) => {
  await boot(page);
  await page.getByRole("option", { name: "Terminal" }).dblclick();
  const terminal = window(page, "Terminal");
  const input = terminal.getByLabel("Terminal input");
  await input.fill("gero run foo");
  await input.press("Enter");
  await expect(terminal.getByText("gero: no program named foo")).toBeVisible();
  await expect(window(page, "Lab")).toHaveCount(0);

  await input.fill("gero run gcd");
  await input.press("Enter");
  await expect(terminal.getByText("opened Lab")).toBeVisible();
  const lab = window(page, "Lab");
  await expect(lab.getByRole("textbox", { name: "Program" })).toHaveValue(/^-- gcd\.gr/);
  await expect(lab.getByRole("status")).toHaveText(/^halted, [\d,]+ steps$/);
});

test("browse in the Terminal shows its two panes in the window, and q comes back to the prompt", async ({ page }) => {
  await boot(page);
  await page.getByRole("option", { name: "Terminal" }).dblclick();
  const terminal = window(page, "Terminal");
  const input = terminal.getByLabel("Terminal input");
  await input.fill("browse");
  await input.press("Enter");
  const directory = terminal.getByRole("group", { name: "Directory" });
  await expect(directory.getByRole("button", { name: "projects/" })).toBeVisible();
  await expect(terminal.getByLabel("Selection")).toBeVisible();
  // Enter on a file pages it inside the window; q there comes back to browse.
  await directory.getByRole("button", { name: "contact.txt" }).click();
  await input.press("Enter");
  await expect(terminal.getByRole("region", { name: "~/contact.txt" })).toBeVisible();
  await input.press("q");
  await expect(directory).toBeVisible();
  await input.press("q");
  await expect(terminal.getByRole("log", { name: "Terminal output" })).toBeVisible();
});

test("the studio's Readme carries the address as a link", async ({ page }) => {
  await boot(page);
  await page.getByRole("option", { name: "Readme" }).dblclick();
  await expect(window(page, "Readme").getByRole("link", { name: "max@jellycat.fr" })).toHaveAttribute("href", "mailto:max@jellycat.fr");
});

test("the studio's Readme shows its rest under its lead from the start at 1280x800, and scrolls to its end", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await boot(page);
  const readme = window(page, "Readme");
  const doc = readme.locator(".app-studio");
  const rest = readme.locator(".app-studio-rest");
  // The window is as tall as the desktop less its margins: the rest's first heading is in view under the lead.
  await expect(rest.getByRole("heading", { name: "Experience" })).toBeInViewport();
  await expect(rest.getByRole("heading", { name: "Languages" })).not.toBeInViewport();
  await expect(rest.getByRole("heading", { level: 3 })).toHaveText(["Experience", "Skills", "Languages"]);
  await doc.evaluate((element) => element.scrollTo(0, element.scrollHeight));
  await expect(rest.getByRole("heading", { name: "Languages" })).toBeInViewport();
  // Esc closes it, as a project's Readme window.
  await doc.focus();
  await page.keyboard.press("Escape");
  await expect(readme).toHaveCount(0);
});

test("less ~/README in the Terminal brings the studio's Readme forward with its text focused, or opens it again once closed", async ({ page }) => {
  await boot(page);
  await page.getByRole("option", { name: "Terminal" }).dblclick();
  const terminal = window(page, "Terminal");
  const input = terminal.getByLabel("Terminal input");
  const readme = window(page, "Readme");
  const text = readme.locator(".app-studio");
  // The Readme the desktop opened with is still open: it comes forward and its text takes the focus, so the keys scroll it and Esc
  // closes it.
  await input.fill("less ~/README");
  await input.press("Enter");
  await expect(terminal.getByText("opened Readme")).toBeVisible();
  await expect(text).toBeFocused();
  await page.keyboard.press("End");
  await expect(readme.getByRole("heading", { name: "Languages" })).toBeInViewport();
  await page.keyboard.press("Escape");
  await expect(readme).toHaveCount(0);
  // Closed, it opens again, focused.
  await input.fill("less ~/README");
  await input.press("Enter");
  await expect(readme.getByRole("heading", { name: "Experience" })).toBeAttached();
  await expect(text).toBeFocused();
});

// A window's title in the browser: whole (no "…"), clear of its boxes, and both its ends in view (nothing in front of them).
async function titleShown(page: Page, name: string) {
  return window(page, name).evaluate((frame) => {
    const title = frame.querySelector<HTMLElement>(".window-title")!;
    const box = title.getBoundingClientRect();
    const boxes = frame.querySelector(".window-boxes")!.getBoundingClientRect();
    const middle = box.y + box.height / 2;
    return {
      whole: title.scrollWidth <= title.clientWidth,
      clear: box.right <= boxes.left + 0.5,
      inView: [box.left + 3, box.right - 3].every((x) => frame.contains(document.elementFromPoint(x, middle))),
    };
  });
}

test("a window at its minimum width keeps its title off its boxes, shortened with … only then", async ({ page }) => {
  await boot(page);
  await page.getByRole("option", { name: "Projects" }).dblclick();
  // The folder puts the focus on its first item when it opens: wait for it, or it takes the focus back from the bar.
  await expect(window(page, "Projects").getByRole("option", { name: "Web" })).toBeFocused();
  const bar = window(page, "Projects").locator(".window-bar");
  await bar.focus();
  for (let step = 0; step < 80; step++) await page.keyboard.press("Shift+ArrowLeft");
  await expect.poll(async () => (await window(page, "Projects").boundingBox())!.width).toBe(220);
  expect(await titleShown(page, "Projects")).toMatchObject({ whole: false, clear: true });
});

// The desktop's start (docs/design.md Desktop): the studio's Readme alone, measured in the browser, so a change to the Readme's type or
// padding that the geometry's model of it (geometry.ts `STUDIO_TYPE`) doesn't follow shows here. In each language: its lead whole, the
// French's long line wrapped only where the model has it so (the compact type in the room left of two icon columns at 768x520).
for (const [locale, viewport] of [
  ["en", { width: 1600, height: 1000 }],
  ["en", { width: 1280, height: 800 }],
  ["en", { width: 768, height: 1024 }],
  ["en", { width: 768, height: 520 }],
  ["fr", { width: 1600, height: 1000 }],
  ["fr", { width: 1280, height: 800 }],
  ["fr", { width: 768, height: 1024 }],
  ["fr", { width: 768, height: 520 }],
] as const) {
  test(`opens the studio's Readme alone, clear of the icons, its lead whole (${locale}, ${viewport.width}x${viewport.height})`, async ({ page, context }) => {
    await context.addCookies([{ name: "jc-lang", value: locale, domain: "127.0.0.1", path: "/" }]);
    await page.setViewportSize(viewport);
    await boot(page);
    const readme = window(page, commonText[locale].readme);
    await expect(readme).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(1);
    // The focus on its window, not its text: no ring before the visitor has done anything.
    await expect(readme).toBeFocused();
    const lines = readme.locator(".app-studio .app-txt > div");
    await expect(lines.last()).toContainText("max@jellycat.fr");
    const lead = readme.locator(".app-studio .app-txt:not(.app-studio-name) > div");
    const heights = await Promise.all((await lead.all()).map(async (line) => (await line.boundingBox())!.height));
    const row = heights.at(-1)!;
    expect(heights.filter((height) => height > row * 1.5).length).toBe(locale === "fr" && viewport.height === 520 ? 1 : 0);
    // On the desktop, and clear of every icon.
    const desk = (await page.locator(".window-layer").boundingBox())!;
    const box = (await readme.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(desk.x);
    expect(box.y).toBeGreaterThanOrEqual(desk.y);
    expect(box.y + box.height).toBeLessThanOrEqual(desk.y + desk.height);
    for (const icon of await page.locator(".desk-icon").all()) {
      const each = (await icon.boundingBox())!;
      expect(box.x + box.width + 6 <= each.x || each.x + each.width <= box.x, await icon.textContent() ?? "").toBe(true);
    }
  });
}

// The icons (docs/design.md Icons and Desktop): 3x on the desktop at every size, each in its 128x112 cell from the top-right corner, its
// icon on the foot of a 51px box and on whole pixels, its label one line 8px under; Trash in the rightmost column's bottom cell. A
// folder's icons are 4x from 730px tall and 3x below.
for (const { width, height, rows, folder } of [
  { width: 1600, height: 1000, rows: 8, folder: 96 },
  { width: 1280, height: 800, rows: 6, folder: 96 },
  { width: 1024, height: 768, rows: 6, folder: 96 },
  { width: 1280, height: 720, rows: 6, folder: 72 },
  { width: 768, height: 520, rows: 4, folder: 72 },
]) {
  test(`lays the icons on their grid, ${rows} rows, 72px across, and ${folder}px in a folder (${width}x${height})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await boot(page);
    const desk = (await page.locator(".window-layer").boundingBox())!;
    const items = page.locator(".desk-icon");
    await expect(items).toHaveCount(8);
    const cells = new Set<string>();
    for (const item of await items.all()) {
      const box = (await item.boundingBox())!;
      const icon = (await item.locator("svg").boundingBox())!;
      const label = (await item.locator("span").boundingBox())!;
      const col = (desk.x + desk.width - (box.x + box.width)) / 128;
      const row = (box.y - desk.y) / 112;
      expect(Number.isInteger(col) && Number.isInteger(row), `${col},${row}`).toBe(true);
      cells.add(`${col},${row}`);
      expect(icon.width).toBe(72);
      expect(icon.height).toBe(51);
      for (const edge of [icon.x, icon.y]) expect(Number.isInteger(edge)).toBe(true);
      expect(label.y - (icon.y + icon.height)).toBe(8);
      expect(label.height).toBeLessThanOrEqual(30);
      expect(label.x).toBeGreaterThanOrEqual(box.x);
      expect(label.x + label.width).toBeLessThanOrEqual(box.x + box.width);
    }
    expect(cells.size).toBe(8);
    const trash = (await page.getByRole("option", { name: "Trash" }).boundingBox())!;
    expect(trash.x + trash.width).toBe(desk.x + desk.width);
    expect(trash.y).toBe(desk.y + (rows - 1) * 112);

    // In a folder only the size is whole: the columns share out the window's width, so an icon's x can fall between pixels, and Chrome
    // draws the SVG snapped to the pixel grid.
    await page.getByRole("option", { name: "Projects" }).dblclick();
    const web = (await window(page, "Projects").getByRole("option", { name: "Web" }).locator("svg").boundingBox())!;
    expect(web.width).toBe(folder);
    expect(Number.isInteger(web.height)).toBe(true);
  });
}
