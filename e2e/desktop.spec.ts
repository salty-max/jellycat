import { expect, test } from "./fixtures";
import type { Page } from "@playwright/test";
import { commonText } from "../app/i18n/common";
import { desktopText } from "../app/os/desktop/text";
import { shellUiText } from "../app/os/shell/text";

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

test("the project's address opens its Info window over Projects, and closing it goes back to the desktop", async ({ page }) => {
  await boot(page, "/projects/hundo");
  const info = window(page, "Hundo Info");
  await expect(info).toBeVisible();
  await expect(window(page, "Projects")).toBeVisible();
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

test("the studio's Readme scrolls from its lead to its rest, which the opening composition keeps out of view at 1280x800", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await boot(page);
  const readme = window(page, "Readme");
  const doc = readme.locator(".app-studio");
  const rest = readme.locator(".app-studio-rest");
  // The rest starts where the window's paper ends at its opening height.
  const view = (await doc.boundingBox())!;
  expect((await rest.boundingBox())!.y).toBeGreaterThanOrEqual(view.y + view.height - 1);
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
  const terminal = window(page, "Terminal");
  const input = terminal.getByLabel("Terminal input");
  const readme = window(page, "Readme");
  const text = readme.locator(".app-studio");
  // The composition's Readme is still open: it comes forward and its text takes the focus, so the keys scroll it and Esc closes it.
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

for (const viewport of [
  { width: 1024, height: 768 },
  { width: 900, height: 640 },
  { width: 768, height: 520 },
]) {
  test(`the opening composition shows the Terminal's title whole (${viewport.width}x${viewport.height})`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await boot(page);
    await expect(window(page, "Projects").getByRole("option", { name: "Web" })).toBeFocused();
    expect(await titleShown(page, "Terminal")).toEqual({ whole: true, clear: true, inView: true });
  });
}

test("a window at its minimum width keeps its title off its boxes, shortened with … only then", async ({ page }) => {
  await boot(page);
  // The folder puts the focus on its first item when it opens: wait for it, or it takes the focus back from the bar.
  await expect(window(page, "Projects").getByRole("option", { name: "Web" })).toBeFocused();
  const bar = window(page, "Projects").locator(".window-bar");
  await bar.focus();
  for (let step = 0; step < 80; step++) await page.keyboard.press("Shift+ArrowLeft");
  await expect.poll(async () => (await window(page, "Projects").boundingBox())!.width).toBe(220);
  expect(await titleShown(page, "Projects")).toMatchObject({ whole: false, clear: true });
});

// The opening composition (docs/design.md Desktop): measured in the browser, so a change to the Readme's type or padding that the
// geometry's model of it (geometry.ts `STUDIO_TYPE`) doesn't follow shows here. In each language: the composition holds the lead of
// either, the French's long line on one line at 1280x800 and wrapped at 834x1112, as the model counts it.
for (const [locale, viewport] of [
  ["en", { width: 1280, height: 800 }],
  ["en", { width: 768, height: 520 }],
  ["en", { width: 834, height: 1112 }],
  ["fr", { width: 1280, height: 800 }],
  ["fr", { width: 768, height: 520 }],
  ["fr", { width: 834, height: 1112 }],
] as const) {
  test(`opens the Readme, the Terminal and Projects in front, the Readme's text clear of Projects (${locale}, ${viewport.width}x${viewport.height})`, async ({ page, context }) => {
    await context.addCookies([{ name: "jc-lang", value: locale, domain: "127.0.0.1", path: "/" }]);
    await page.setViewportSize(viewport);
    await boot(page);
    const d = { ...commonText[locale], terminal: desktopText[locale].terminal };
    const projects = window(page, d.projects);
    await expect(projects.getByRole("option", { name: "Web" })).toBeFocused();
    await expect(window(page, d.terminal).getByLabel(shellUiText[locale].input)).not.toBeFocused();
    const top = (await projects.boundingBox())!.y;
    const lines = window(page, d.readme).locator(".app-studio .app-txt > div");
    await expect(lines.last()).toContainText("max@jellycat.fr");
    for (const line of await lines.all()) expect((await line.boundingBox())!.y + (await line.boundingBox())!.height).toBeLessThanOrEqual(top);
    // The French's long line: one row where the model has it whole, two where it wraps. The lead's lines, the name's left out (it is
    // drawn larger); a row is the Contact line's, which never wraps.
    const lead = window(page, d.readme).locator(".app-studio .app-txt:not(.app-studio-name) > div");
    const heights = await Promise.all((await lead.all()).map(async (line) => (await line.boundingBox())!.height));
    const row = heights.at(-1)!;
    const wrapped = heights.filter((height) => height > row * 1.5).length;
    expect(wrapped).toBe(locale === "fr" && viewport.width === 834 ? 1 : 0);
    const desk = (await page.locator(".window-layer").boundingBox())!;
    for (const name of [d.readme, d.terminal, d.projects]) {
      const box = (await window(page, name).boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(desk.x);
      expect(box.y).toBeGreaterThanOrEqual(desk.y);
      expect(box.x + box.width).toBeLessThanOrEqual(desk.x + desk.width);
      expect(box.y + box.height).toBeLessThanOrEqual(desk.y + desk.height);
    }
  });
}

// The icons' sizes (docs/design.md Icons and Desktop): the large icons at 3x in the column and 4x in a folder from 730px tall, at 2x and
// 3x below, the column's on whole pixels, its seven in order with Trash at the foot and every label on one line.
for (const { width, height, column, folder } of [
  { width: 1600, height: 1000, column: 72, folder: 96 },
  { width: 1280, height: 800, column: 72, folder: 96 },
  { width: 1024, height: 768, column: 72, folder: 96 },
  { width: 1280, height: 720, column: 48, folder: 72 },
  { width: 768, height: 520, column: 48, folder: 72 },
]) {
  test(`draws the icons ${column}px across in the column and ${folder}px in a folder, the column whole (${width}x${height})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await boot(page);
    const desk = (await page.locator(".window-layer").boundingBox())!;
    const items = page.locator(".desk-icon");
    await expect(items).toHaveCount(7);
    let bottom = desk.y;
    for (const item of await items.all()) {
      const icon = (await item.locator("svg").boundingBox())!;
      const label = (await item.locator("span").boundingBox())!;
      expect(icon.width).toBe(column);
      for (const edge of [icon.x, icon.y, icon.height]) expect(Number.isInteger(edge)).toBe(true);
      expect(icon.y).toBeGreaterThanOrEqual(bottom);
      expect(label.height).toBeLessThanOrEqual(30);
      bottom = label.y + label.height;
    }
    expect(bottom).toBeLessThanOrEqual(desk.y + desk.height);
    const trash = (await items.last().boundingBox())!;
    expect(desk.y + desk.height - (trash.y + trash.height)).toBeLessThanOrEqual(12);

    // In a folder only the size is whole: the columns share out the window's width, so an icon's x can fall between pixels (555.5 at
    // 1280x800), and Chrome draws the SVG snapped to the pixel grid.
    const web = (await window(page, "Projects").getByRole("option", { name: "Web" }).locator("svg").boundingBox())!;
    expect(web.width).toBe(folder);
    expect(Number.isInteger(web.height)).toBe(true);
  });
}
