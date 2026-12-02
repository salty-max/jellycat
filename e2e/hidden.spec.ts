import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";

// The hidden things (docs/phase-3.md §4, H1): the shell's unlisted commands (dmesg, uname -v, uptime, sectors, bitmap), About's credits
// behind its cat, the phone's About behind the footer's Jelly-OS 1.0, and type-to-select on the desktop and in a folder. Each is found by
// curiosity and never in the way; each works by keyboard and is named for a screen reader.

const win = (page: Page, name: string) => page.getByRole("dialog", { name, exact: true });

async function desktop(page: Page) {
  await page.goto("/");
  await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "desktop");
}

/** Tab until `target` has the focus. */
async function tabTo(page: Page, target: Locator, { back = false, max = 40 } = {}) {
  for (let presses = 0; presses <= max; presses++) {
    if (await target.evaluate((element) => element === document.activeElement).catch(() => false)) return;
    await page.keyboard.press(back ? "Shift+Tab" : "Tab");
  }
  throw new Error(`${max} presses never reached ${target}`);
}

test.describe("the desktop", () => {
  test.skip(({ isMobile }) => isMobile, "the Terminal, About and the icons are the desktop's");

  test("the Terminal's unlisted commands: dmesg, uname -v, uptime, sectors and bitmap; Tab finds them, help doesn't", async ({ page }) => {
    await desktop(page);
    await page.getByRole("option", { name: "Terminal", exact: true }).dblclick();
    const terminal = win(page, "Terminal");
    const input = terminal.getByLabel("Terminal input", { exact: true });
    const log = terminal.getByRole("log", { name: "Terminal output" });
    const type = async (line: string) => {
      await input.fill(line);
      await input.press("Enter");
    };
    await terminal.getByRole("button", { name: "Zoom", exact: true }).click();

    await type("help");
    for (const name of ["dmesg", "uptime", "sectors", "bitmap"]) await expect(log).not.toContainText(name);

    // `d` and Tab: date and dmesg.
    await input.fill("d");
    await input.press("Tab");
    await expect(log.getByText(/^date\s+dmesg$/)).toBeVisible();

    await type("dmesg");
    await expect(log.getByText("Jelly-OS 1.0 tty1", { exact: true }).last()).toBeVisible();
    for (const label of ["Memory", "Processors", "Screen", "Clock", "Jelly HD", "Projects", "Lab"]) await expect(log.getByText(new RegExp(`^${label}\\s*$`))).toBeVisible();
    // The labels are dim, as the boot prints them; Chrome gives its memory, processors and screen.
    await expect(log.getByText(/^Memory\s*$/)).toHaveClass("text-phosphor-dim");
    await expect(log).toContainText(/Memory\s+at least \d+ GB/);
    await expect(log).toContainText(/Screen\s+\d+ x \d+/);
    await expect(log).toContainText(/Projects\s+19: web 4, addons 11, engines 1, tools 3/);
    await expect(log).not.toContainText("Starting up");

    await type("uname -v");
    await expect(log.getByText(/^([0-9a-f]{7}|-) \w{3} \w{3} \d{2} \d{4} \d{2}:\d{2}:\d{2}$/)).toBeVisible();
    await type("uptime");
    await expect(log.getByText(/^\d{2}:\d{2}:\d{2} up \d+ min, 1 user$/)).toBeVisible();

    await type("sectors");
    await expect(log.getByText("opened Sectors", { exact: true })).toBeVisible();
    await expect(win(page, "Sectors")).toBeVisible();
    await input.focus();
    await type("bitmap");
    await expect(log.getByText("opened Bitmap", { exact: true })).toBeVisible();
    await expect(win(page, "Bitmap")).toBeVisible();
  });

  test("About's cat is a button named Credits: Enter shows what the browser runs, OK stays the default, the focus stays", async ({ page }) => {
    await desktop(page);
    await page.getByRole("menubar").getByRole("menuitem", { name: "Jelly-OS", exact: true }).press("Enter");
    await page.getByRole("menuitem", { name: "About Jelly-OS" }).press("Enter");
    const about = page.getByRole("alertdialog", { name: "Jelly-OS 1.0" });
    const ok = about.getByRole("button", { name: "OK" });
    await expect(ok).toBeFocused();
    const credits = about.getByRole("button", { name: "Credits" });
    await expect(credits).toHaveAttribute("aria-expanded", "false");
    await expect(about.getByText("Built with")).toBeHidden();
    const shut = (await about.boundingBox())!;

    await page.keyboard.press("Shift+Tab");
    await expect(credits).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(credits).toHaveAttribute("aria-expanded", "true");
    await expect(credits).toBeFocused();
    await expect(about.getByText("Built with")).toBeVisible();
    for (const line of [/^React 19\.\d+\.\d+$/, /^React Router \d+\.\d+\.\d+$/, /^Base UI \d+\.\d+\.\d+$/, /^zustand \d+\.\d+\.\d+$/, /^VT323$/, /^gero \d+\.\d+\.\d+$/]) {
      await expect(about.getByText(line)).toBeVisible();
    }
    await expect(about.getByText("SIL Open Font License 1.1")).toBeVisible();
    await expect(about).not.toContainText(/isbot|@react-router\/node/);
    // The dialog grows, its width kept; OK keeps its second frame.
    const open = (await about.boundingBox())!;
    expect(open.height).toBeGreaterThan(shut.height);
    expect(open.width).toBe(shut.width);
    await expect(ok).toHaveAttribute("data-default");

    // Space hides them again; About opens with them hidden.
    await page.keyboard.press("Space");
    await expect(about.getByText("Built with")).toBeHidden();
    await page.keyboard.press("Enter");
    await expect(about.getByText("Built with")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(about).toHaveCount(0);
    await page.getByRole("menubar").getByRole("menuitem", { name: "Jelly-OS", exact: true }).click();
    await page.getByRole("menuitem", { name: "About Jelly-OS" }).click();
    await expect(about.getByRole("button", { name: "Credits" })).toHaveAttribute("aria-expanded", "false");
    await about.getByRole("button", { name: "Credits" }).click();
    await expect(about.getByText("Built with")).toBeVisible();
    await ok.click();
    await expect(about).toHaveCount(0);
  });

  test("letters typed on the desktop's icons and in a folder select the one whose name starts with them", async ({ page }) => {
    await desktop(page);
    const icons = page.getByRole("listbox", { name: "Desktop" });
    await icons.getByRole("option", { name: "Jelly HD" }).click();
    await page.keyboard.type("t");
    await expect(icons.getByRole("option", { name: "Terminal" })).toBeFocused();
    await expect(icons.getByRole("option", { name: "Terminal" })).toHaveAttribute("aria-selected", "true");
    await page.keyboard.type("t");
    await expect(icons.getByRole("option", { name: "Trash" })).toBeFocused();
    // Letters typed within a second go on with the run (`ttpro` names nothing): after a pause they start a new one.
    await page.waitForTimeout(1100);
    await page.keyboard.type("pro");
    await expect(icons.getByRole("option", { name: "Projects" })).toBeFocused();
    // Enter opens it; in the folder, letters pick an item.
    await page.keyboard.press("Enter");
    const projects = win(page, "Projects");
    await expect(projects.getByRole("option", { name: "Web" })).toBeFocused();
    await page.keyboard.type("e");
    await expect(projects.getByRole("option", { name: "Engines" })).toBeFocused();
    await expect(projects.getByRole("option", { name: "Engines" })).toHaveAttribute("aria-selected", "true");
    // A pause, then a new run: Addons.
    await page.waitForTimeout(1100);
    await page.keyboard.type("a");
    await expect(projects.getByRole("option", { name: "Addons" })).toBeFocused();
    // The arrows keep their job.
    await page.keyboard.press("ArrowRight");
    await expect(projects.getByRole("option", { name: "Engines" })).toBeFocused();
  });
});

test.describe("the phone", () => {
  test.skip(({ isMobile }) => !isMobile, "the phone's footer");

  test("the footer's Jelly-OS 1.0 opens the About sheet: the build and the credits; Esc, back and the close box close it", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "phone");
    const button = page.getByRole("contentinfo").getByRole("button", { name: "Jelly-OS 1.0" });
    await expect(button).toHaveAttribute("aria-haspopup", "dialog");
    await button.tap();
    const sheet = win(page, "Jelly-OS 1.0");
    await expect(sheet).toBeVisible();
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await expect(sheet.getByText("Jellycat Studio")).toBeVisible();
    await expect(sheet.getByText(/^([0-9a-f]{7}|-)$/)).toBeVisible();
    await expect(sheet.getByText(/^\w{3} \w{3} \d{2} \d{4} \d{2}:\d{2}:\d{2}$/)).toBeVisible();
    await expect(sheet.getByText("Built with")).toBeVisible();
    await expect(sheet.getByText("SIL Open Font License 1.1")).toBeVisible();
    await expect(sheet.getByText(/^React 19\.\d+\.\d+$/)).toBeVisible();

    // Esc, the real key, as the browser closes a modal dialog; the focus goes back to the button.
    await page.keyboard.press("Escape");
    await expect(sheet).toHaveCount(0);
    await expect(button).toBeFocused();
    await expect(button).toHaveAttribute("aria-expanded", "false");

    // Android's back gesture asks the dialog to close, as its close watcher does.
    await button.tap();
    await expect(sheet).toBeVisible();
    await page.locator("dialog").evaluate((dialog) => (dialog as HTMLDialogElement).requestClose());
    await expect(sheet).toHaveCount(0);
    await expect(button).toBeFocused();

    // The close box, and a tap on the dithered page.
    await button.tap();
    await sheet.getByRole("button", { name: "Close" }).tap();
    await expect(sheet).toHaveCount(0);
    await expect(button).toBeFocused();
    await button.tap();
    await page.touchscreen.tap(200, 40);
    await expect(sheet).toHaveCount(0);

    // By keyboard: Enter opens it with the focus on the close box.
    await tabTo(page, button, { back: true });
    await page.keyboard.press("Enter");
    await expect(sheet.getByRole("button", { name: "Close" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(sheet).toHaveCount(0);
    await expect(button).toBeFocused();
  });

  test("nothing of the desktop's code loads for it", async ({ page }) => {
    // Every script the phone fetches, read: none holds the desktop's surface, its About or its shell, whatever chunk it is named after.
    const bodies: Promise<string>[] = [];
    page.on("response", (response) => response.request().resourceType() === "script" && bodies.push(response.text().catch(() => "")));
    await page.goto("/");
    await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "phone");
    await page.getByRole("button", { name: "Jelly-OS 1.0" }).tap();
    await expect(win(page, "Jelly-OS 1.0")).toBeVisible();
    const scripts = await Promise.all(bodies);
    expect(scripts.length).toBeGreaterThan(0);
    for (const marker of ["desk-icons", "alert-credits", "[jellycat] 0:"]) expect(scripts.filter((body) => body.includes(marker))).toHaveLength(0);
  });
});
