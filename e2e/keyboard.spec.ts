import { expect, test } from "./fixtures";
import type { Locator, Page } from "@playwright/test";

// The OS with no mouse: every app opened and closed from the keyboard alone, on the desktop and on the phone. Nothing here clicks.
// Focus moves only by the keys a visitor has (Tab, Shift+Tab, the arrows, Enter, Esc), so each step also proves that what it
// reaches is in the tab order.

const win = (page: Page, name: string) => page.getByRole("dialog", { name });

/** Presses Tab (Shift+Tab with `back`) until the target has the focus, and fails if it never does. */
async function tabTo(page: Page, target: Locator, { back = false, max = 60 } = {}) {
  for (let presses = 0; presses <= max; presses++) {
    if (await target.evaluate((element) => element === document.activeElement).catch(() => false)) return;
    await page.keyboard.press(back ? "Shift+Tab" : "Tab");
  }
  throw new Error(`${max} presses of ${back ? "Shift+Tab" : "Tab"} never reached ${target}`);
}

/** The name of what has the focus: its label (the cat menu is an icon), else its text. */
const focused = (page: Page) =>
  page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent?.trim() ?? "");

/** Presses a key and waits for the focus to move (the menus move it a moment after the key). */
async function step(page: Page, key: string) {
  const before = await focused(page);
  await page.keyboard.press(key);
  await expect.poll(() => focused(page)).not.toBe(before);
}

/** Opens a menu of the menu bar from the keyboard and picks an item: Tab to the bar, the arrows across and down, Enter. */
async function pick(page: Page, menu: string, item: string) {
  // The bar is one tab stop, on the menu last used.
  await tabTo(page, page.getByRole("menubar").locator('[role="menuitem"][tabindex="0"]'));
  for (let steps = 0; steps < 6 && (await focused(page)) !== menu; steps++) await step(page, "ArrowRight");
  expect(await focused(page)).toBe(menu);
  await step(page, "ArrowDown");
  for (let steps = 0; steps < 12 && (await focused(page)) !== item; steps++) await step(page, "ArrowDown");
  const exact = new RegExp(`^${item.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`);
  await expect(page.getByRole("menu").locator('[role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"]').filter({ hasText: exact })).toBeFocused();
  await page.keyboard.press("Enter");
}

test.describe("the desktop", () => {
  test.skip(({ isMobile }) => isMobile, "the desktop is for computers");

  test("every app opens and closes with no mouse", async ({ page }) => {
    // The function isn't served here (scripts/serve.mjs serves files): Contact's send is answered by a stub.
    await page.route("**/api/contact", (route) => route.fulfill({ json: { ok: true } }));
    await page.goto("/");
    await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "desktop");

    // The desktop starts with the Readme alone. Tab reaches the icons, the arrows walk them, and Enter opens Projects with the focus
    // on its first item; Enter opens a folder, then a project's Info window.
    await expect(win(page, "Readme")).toBeFocused();
    // The icons come before the windows: Shift+Tab from the Readme's frame reaches them.
    await tabTo(page, page.getByRole("listbox", { name: "Desktop" }).getByRole("option", { name: "Jelly HD" }), { back: true });
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(win(page, "Projects").getByRole("option", { name: "Web" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(win(page, "Web").getByRole("option", { name: /Hundo/ })).toBeFocused();
    await page.keyboard.press("Enter");
    const info = win(page, "Hundo Info");
    await expect(info).toBeVisible();
    await expect(page).toHaveURL(/\/projects\/hundo$/);

    // Enter in the Info window is Open Readme; Esc closes the README.
    await page.keyboard.press("Enter");
    const readme = win(page, "Hundo Readme");
    await expect(readme.getByRole("heading", { name: "Hundo" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(readme).toHaveCount(0);

    // View opens the screenshots; the arrows step, Esc closes.
    await tabTo(page, info.getByRole("button", { name: "View" }));
    await page.keyboard.press("Enter");
    const viewer = win(page, "Hundo Screenshots");
    await expect(viewer.getByText("1 of 3")).toBeVisible();
    await page.keyboard.press("ArrowRight");
    await expect(viewer.getByText("2 of 3")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(viewer).toHaveCount(0);

    // A window's Close box, reached with Shift+Tab, closes it; closing the Info window takes the address back to the desktop.
    await tabTo(page, info.getByRole("button", { name: "Close" }), { back: true });
    await page.keyboard.press("Enter");
    await expect(info).toHaveCount(0);
    await expect(page).toHaveURL(/\/$/);

    // File > Close Window closes the window in front.
    await tabTo(page, win(page, "Web").getByRole("option", { name: /Hundo/ }));
    await pick(page, "File", "Close Window");
    await expect(win(page, "Web")).toHaveCount(0);

    // The desktop's icons: Jelly HD holds the studio's Readme, the legal notice, the Terminal and the Control Panel. The icons' tab
    // stop is Projects, selected since; ↑ steps to Jelly HD.
    await tabTo(page, page.getByRole("listbox", { name: "Desktop" }).getByRole("option", { name: "Projects" }));
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Enter");
    const hd = win(page, "Jelly HD");
    await expect(hd.getByRole("option", { name: "Projects" })).toBeFocused();

    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    const studio = win(page, "Readme");
    await expect(studio.getByRole("link", { name: "max@jellycat.fr" })).toBeVisible();
    await tabTo(page, studio.getByRole("button", { name: "Close" }), { back: true });
    await page.keyboard.press("Enter");
    await expect(studio).toHaveCount(0);

    // The legal notice, next: its text takes the focus, Esc closes the window and the focus comes back to the item.
    await tabTo(page, hd.getByRole("option", { name: "Readme" }));
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    const legal = win(page, "Legal notice");
    await expect(legal.locator(".app-doc")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(legal).toHaveCount(0);
    await expect(hd.getByRole("option", { name: "Legal notice" })).toBeFocused();

    // The Terminal takes the focus at its prompt; on an empty line Shift+Tab leaves it, for its Close box.
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    const terminal = win(page, "Terminal");
    const input = terminal.getByLabel("Terminal input");
    await expect(input).toBeFocused();
    await page.keyboard.type("ls");
    await page.keyboard.press("Enter");
    await expect(terminal.getByRole("button", { name: /^projects/ })).toBeVisible();
    // `gero run fizzbuzz` opens the Lab on that program and runs it; the Lab's Close box, reached with Shift+Tab, closes it.
    await page.keyboard.type("gero run fizzbuzz");
    await page.keyboard.press("Enter");
    const fromTerminal = win(page, "Lab");
    await expect(fromTerminal.getByRole("status")).toHaveText("halted, 1,076 steps");
    await expect(fromTerminal.getByRole("log")).toContainText("FizzBuzz");
    await tabTo(page, fromTerminal.getByRole("button", { name: "Close" }), { back: true });
    await page.keyboard.press("Enter");
    await expect(fromTerminal).toHaveCount(0);
    await tabTo(page, terminal.getByRole("button", { name: "Close" }), { back: true });
    await page.keyboard.press("Enter");
    await expect(terminal).toHaveCount(0);

    // The Lab: Enter on its window runs fizzbuzz and the button becomes Run again with the focus; Tab reaches the picker, whose
    // menu the arrows and Enter drive; Shift+Tab reaches the Close box.
    await tabTo(page, hd.getByRole("option", { name: "Terminal" }));
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    const lab = win(page, "Lab");
    await expect(lab.getByRole("textbox", { name: "Program" })).toHaveValue(/^-- fizzbuzz\.gr/);
    // The window's own body has the focus, so Enter reaches it (as the Info window's does).
    await expect(lab.locator(".app-lab")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(lab.getByRole("status")).toHaveText("halted, 1,076 steps");
    await expect(lab.getByRole("button", { name: "Run" })).toBeFocused();
    await tabTo(page, lab.getByRole("button", { name: "fizzbuzz.gr" }), { back: true });
    await page.keyboard.press("Enter");
    await expect(page.getByRole("menu")).toBeVisible();
    for (let steps = 0; steps < 14 && (await focused(page)) !== "gcd.gr"; steps++) await step(page, "ArrowDown");
    expect(await focused(page)).toBe("gcd.gr");
    await page.keyboard.press("Enter");
    await expect(lab.getByRole("button", { name: "gcd.gr" })).toBeVisible();
    await tabTo(page, lab.getByRole("textbox", { name: "Program" }));
    await page.keyboard.press("Control+Enter");
    await expect(lab.getByRole("status")).toHaveText(/^halted, [\d,]+ steps$/);
    await tabTo(page, lab.getByRole("button", { name: "Close" }), { back: true });
    await page.keyboard.press("Enter");
    await expect(lab).toHaveCount(0);

    // Contact opens with the focus in Name; Tab walks the fields, the notice (it scrolls) and Send; Enter sends.
    await tabTo(page, hd.getByRole("option", { name: "Lab" }));
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    const contact = win(page, "Contact");
    await expect(contact.getByLabel("Name")).toBeFocused();
    await page.keyboard.type("Ada");
    await page.keyboard.press("Tab");
    await page.keyboard.type("ada@example.com");
    await page.keyboard.press("Tab");
    await page.keyboard.type("Hello by keyboard.");
    await tabTo(page, contact.getByRole("button", { name: "Send" }));
    await page.keyboard.press("Enter");
    await expect(contact.getByRole("status")).toHaveText("Message sent.");
    await tabTo(page, contact.getByRole("button", { name: "Close" }), { back: true });
    await page.keyboard.press("Enter");
    await expect(contact).toHaveCount(0);

    // Sectors: the screen has the focus, the arrows play, Esc closes and the focus goes back to Jelly HD's item.
    await tabTo(page, hd.getByRole("option", { name: "Contact" }));
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    const sectors = win(page, "Sectors");
    await expect(sectors.getByRole("group", { name: "Screen" })).toBeFocused();
    await expect(sectors.locator(".app-info")).toContainText("Disk 1 of 12");
    await page.keyboard.press("ArrowDown");
    await expect(sectors.getByRole("status")).toHaveText("Row 2, column 1. Free: down, right.");
    await page.keyboard.press("Escape");
    await expect(sectors).toHaveCount(0);

    // Bitmap: the drawing has the focus, the arrows move its cursor and Space lays a pixel; the tools are a radio group the arrows
    // move through; a line is drawn corner to corner; Esc closes and the focus goes back to Jelly HD's item.
    await tabTo(page, hd.getByRole("option", { name: "Sectors" }));
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    const bitmap = win(page, "Bitmap");
    const drawing = bitmap.getByRole("application", { name: "Drawing, 128 by 96" });
    await expect(drawing).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Space");
    await expect(bitmap.getByRole("status")).toHaveText("x 64, y 47, ink");
    await tabTo(page, bitmap.getByRole("radio", { name: "Pencil" }), { back: true });
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await expect(bitmap.getByRole("radio", { name: "Line" })).toBeChecked();
    await tabTo(page, drawing);
    await page.keyboard.press("Enter");
    await page.keyboard.press("Shift+ArrowDown");
    await page.keyboard.press("Enter");
    await expect(bitmap.getByRole("status")).toHaveText("x 64, y 55, ink");
    await page.keyboard.press("Control+z");
    await expect(bitmap.getByRole("status")).toHaveText("x 64, y 55, paper");
    await page.keyboard.press("Escape");
    await expect(bitmap).toHaveCount(0);

    // The Control Panel: the arrows pick a phosphor.
    await tabTo(page, hd.getByRole("option", { name: "Bitmap" }));
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    const panel = win(page, "Control Panel");
    await tabTo(page, panel.getByRole("radio", { name: "Green" }));
    await page.keyboard.press("ArrowDown");
    await expect(page.locator("html")).toHaveAttribute("data-phosphor", "amber");
    await page.keyboard.press("ArrowUp");
    await expect(page.locator("html")).toHaveAttribute("data-phosphor", "green");
    // Sound, on by default: Space turns it off in the Control Panel, Special's Sound turns it on again.
    const sound = panel.getByRole("checkbox", { name: "On" });
    await tabTo(page, sound);
    await expect(sound).toBeChecked();
    await page.keyboard.press("Space");
    await expect(sound).not.toBeChecked();
    await pick(page, "Special", "Sound");
    await expect(sound).toBeChecked();
    await tabTo(page, panel.getByRole("button", { name: "Close" }), { back: true });
    await page.keyboard.press("Enter");
    await expect(panel).toHaveCount(0);

    await tabTo(page, hd.getByRole("button", { name: "Close" }), { back: true });
    await page.keyboard.press("Enter");
    await expect(hd).toHaveCount(0);

    // The Trash, at the foot of the right column: End reaches the last icon a reader meets (Sectors, under Contact in the second
    // column at 1280x720), ↑ twice the Trash (Contact, then the Trash above it in reading order).
    await tabTo(page, page.getByRole("listbox", { name: "Desktop" }).getByRole("option", { name: "Jelly HD" }));
    await page.keyboard.press("End");
    await expect(page.getByRole("option", { name: "Sectors" })).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(page.getByRole("option", { name: "Contact" })).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(page.getByRole("option", { name: "Trash" })).toBeFocused();
    await page.keyboard.press("Enter");
    const trash = win(page, "Trash");
    await expect(trash.getByText("0 items")).toBeVisible();
    await tabTo(page, trash.getByRole("button", { name: "Close" }), { back: true });
    await page.keyboard.press("Enter");
    await expect(trash).toHaveCount(0);

    // The menu bar's dialogs: About's cat (Credits) shows the credits on Enter, About closes on Enter (OK), Shut Down... on Esc (Cancel),
    // then shuts down on Enter.
    await pick(page, "Jelly-OS", "About Jelly-OS");
    const about = page.getByRole("alertdialog", { name: "Jelly-OS 1.0" });
    await expect(about.getByRole("button", { name: "OK" })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(about.getByRole("button", { name: "Credits" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(about.getByText("Built with")).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(about.getByRole("button", { name: "OK" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(about).toHaveCount(0);

    await pick(page, "Special", "Shut Down...");
    const ask = page.getByRole("alertdialog", { name: "Shut down Jelly-OS?" });
    await expect(ask.getByRole("button", { name: "Shut Down" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(ask).toHaveCount(0);
    await pick(page, "Special", "Shut Down...");
    await expect(ask.getByRole("button", { name: "Shut Down" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "off");
    // The shut-down screen is one button: Tab reaches it, Enter restarts.
    await tabTo(page, page.getByRole("button", { name: /has shut down/ }));
    await page.keyboard.press("Enter");
    // The boot animation plays (about 4.3 s, e2e/boot.spec.ts has it): any key ends it.
    await page.keyboard.press("Space");
    await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "desktop");
    await expect(win(page, "Readme")).toBeVisible();
  });
});

test.describe("the phone", () => {
  test.skip(({ isMobile }) => !isMobile, "the phone's page");

  test("a project, the viewer and the Control Panel's sheet work with no pointer", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "phone");

    // A folder tab, then a card's link: Enter follows each.
    await tabTo(page, page.getByRole("navigation", { name: "On this page" }).getByRole("link", { name: /Engines/ }));
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/#engines$/);
    await tabTo(page, page.getByRole("link", { name: "Gero", exact: true }));
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/projects\/gero$/);
    await expect(page.getByRole("heading", { level: 1, name: "Gero" })).toBeVisible();

    // A picture opens the viewer, with the focus on Close; the arrows step, Esc closes and gives the focus back to the picture.
    const picture = page.getByRole("region", { name: /Screenshots/ }).getByRole("button").first();
    await tabTo(page, picture);
    await page.keyboard.press("Enter");
    const viewer = page.getByRole("dialog", { name: "Gero Screenshots" });
    await expect(viewer.getByRole("button", { name: "Close" })).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(viewer.getByRole("status")).toHaveText("2 of 2");
    await page.keyboard.press("ArrowLeft");
    await expect(viewer.getByRole("status")).toHaveText("1 of 2");
    // Tab stays inside it: round its three buttons (and, past the last, the browser's own controls), never to the page behind.
    for (let presses = 0; presses < 5; presses++) {
      await page.keyboard.press("Tab");
      expect(await page.evaluate(() => document.activeElement === document.body || !!document.activeElement?.closest("dialog"))).toBe(true);
    }
    await tabTo(page, viewer.getByRole("button", { name: "Close" }));
    await page.keyboard.press("Escape");
    await expect(viewer).toHaveCount(0);
    await expect(picture).toBeFocused();

    // The header's button opens the sheet with the focus on the checked phosphor; the arrows pick one, Space an effect.
    const button = page.getByRole("button", { name: "Control Panel" });
    await tabTo(page, button, { back: true });
    await page.keyboard.press("Enter");
    const sheet = page.getByRole("dialog", { name: "Control Panel" });
    await expect(sheet.getByRole("radio", { name: "Green" })).toBeFocused();
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("ArrowDown");
    await expect(page.locator("html")).toHaveAttribute("data-phosphor", "amber");
    await tabTo(page, sheet.getByRole("checkbox", { name: "Glow" }));
    await page.keyboard.press("Space");
    await expect(page.locator("html")).toHaveAttribute("data-glow", "false");
    // Sound's On, the sheet's last row, on by default: Space turns it off and on.
    const sound = sheet.getByRole("checkbox", { name: "On" });
    await tabTo(page, sound);
    await expect(sound).toBeChecked();
    await page.keyboard.press("Space");
    await expect(sound).not.toBeChecked();
    await page.keyboard.press("Space");
    await expect(sound).toBeChecked();
    await page.keyboard.press("Escape");
    await expect(sheet).toHaveCount(0);
    await expect(button).toBeFocused();
    await expect(button).toHaveAttribute("aria-expanded", "false");

    // The close box closes it too.
    await page.keyboard.press("Enter");
    await tabTo(page, sheet.getByRole("button", { name: "Close" }), { back: true });
    await page.keyboard.press("Enter");
    await expect(sheet).toHaveCount(0);
    await expect(button).toBeFocused();

    // The footer's Jelly-OS 1.0 opens the About sheet with the focus on its close box; Esc closes it.
    const os = page.getByRole("contentinfo").getByRole("button", { name: "Jelly-OS 1.0" });
    await tabTo(page, os, { back: true });
    await page.keyboard.press("Enter");
    const about = page.getByRole("dialog", { name: "Jelly-OS 1.0" });
    await expect(about.getByRole("button", { name: "Close" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(about).toHaveCount(0);
    await expect(os).toBeFocused();
  });
});

test.describe("the contact form on the phone", () => {
  test.skip(({ isMobile }) => !isMobile, "the phone's page");

  test("is reached from the home page, filled and sent with no pointer", async ({ page }) => {
    await page.route("**/api/contact", (route) => route.fulfill({ json: { ok: true } }));
    await page.goto("/");
    await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "phone");
    await tabTo(page, page.getByRole("region", { name: "Contact" }).getByRole("link", { name: "Contact" }));
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/contact$/);
    await tabTo(page, page.getByLabel("Name"));
    await page.keyboard.type("Ada");
    await page.keyboard.press("Tab");
    await page.keyboard.type("ada@example.com");
    await page.keyboard.press("Tab");
    await page.keyboard.type("Hello by keyboard.");
    await tabTo(page, page.getByRole("button", { name: "Send" }));
    await page.keyboard.press("Enter");
    await expect(page.getByRole("status")).toHaveText("Message sent.");
  });
});

test("404.html: Tab reaches the way home", async ({ page }, info) => {
  await page.goto("/no/such/page");
  await tabTo(page, page.getByRole("link", { name: "Go to the home page" }));
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", info.project.name === "phone" ? "phone" : "desktop");
});
