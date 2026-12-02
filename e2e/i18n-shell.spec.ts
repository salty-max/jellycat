import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { help } from "../app/core/shell-text";
import { commonText } from "../app/i18n/common";
import { bootText } from "../app/os/boot/text";
import { desktopText } from "../app/os/desktop/text";
import { shellUiText } from "../app/os/shell/text";
import { leftovers, OTHER, saysIn, setLanguage, type Locale } from "./i18n-words";

// The shell and the boot in one language from end to end (docs/i18n-plan.md, "One language per page"): with the `jc-lang` cookie set,
// the Terminal runs every command and every error, `browse` and its pager, the lines it prints when it opens a window, and the
// desktop shuts down and restarts, so the shut-down screen and the boot's log show. Nothing the site says in the other language shows
// (e2e/i18n-words.ts: every dictionary, the files' and the READMEs' text included), in the text or a label, and no element but the switch
// carries a `lang`.

test.skip(({ isMobile }) => isMobile, "the Terminal and the boot are the desktop's");

const window = (page: Page, name: string) => page.getByRole("dialog", { name, exact: true });
const menu = (page: Page, name: string) => page.getByRole("menubar").getByRole("menuitem", { name, exact: true });

/** The commands that print a message, wrong on purpose or not: every error the shell has, and what prints dates and listings. */
const LINES = [
  "help",
  "frobnicate",
  "ls nope",
  "cd nope",
  "cd README",
  "cat",
  "cat nope",
  "cat projects",
  "less",
  "less nope",
  "less projects",
  "open",
  "open zzz",
  "view",
  "view zzz",
  "gero x",
  "gero run",
  "theme pink",
  "crt maybe",
  "lang de",
  "lang",
  "date",
  "tree",
  "open hundo",
  // The unlisted ones: the boot's log, the build, the time since the desktop started.
  "dmesg",
  "uname -v",
  "uptime",
];

/**
 * Runs every command in the Terminal, browses (a project's card, `..`, a file paged), opens the windows the Terminal opens, then shuts
 * down and restarts, gathering what is left in the other language each time something new shows. A key goes to the prompt's field,
 * which keeps the keys whatever window is in front.
 */
async function walk(page: Page, locale: Locale): Promise<string[]> {
  const t = shellUiText[locale];
  const d = { ...commonText[locale], ...desktopText[locale] };
  const found = new Set<string>();
  const look = async () => {
    for (const text of await leftovers(page, locale)) found.add(text);
  };

  await page.goto("/");
  await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "desktop");
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
  await page.getByRole("option", { name: d.terminal, exact: true }).dblclick();
  const terminal = window(page, d.terminal);
  const input = terminal.getByLabel(t.input, { exact: true });
  const log = terminal.getByRole("log", { name: t.output });
  await expect(log).toBeVisible();
  await look();
  const type = async (line: string) => {
    await input.fill(line);
    await input.press("Enter");
  };

  // browse: the panes, `..`, a project's card, a file paged and its key bar. The window is zoomed first, so the card has the room:
  // this walk checks words, not the window's size.
  await terminal.getByRole("button", { name: d.zoom, exact: true }).click();
  await type("browse");
  const list = terminal.getByRole("group", { name: t.directory });
  const selection = terminal.getByRole("region", { name: t.selection });
  await expect(list).toBeVisible();
  await look();
  await input.press("Enter");
  await expect(selection).toHaveText(t.parent);
  await look();
  const selected = list.locator('[aria-current="true"]');
  for (const name of ["web/", "hundo/"]) {
    for (let step = 0; step < 12 && (await selected.textContent()) !== name; step++) await input.press("j");
    await expect(selected).toHaveText(name);
    if (name === "web/") await input.press("Enter");
  }
  await expect(selection).toContainText(commonText[locale].stack);
  await look();
  await input.press("Backspace");
  await input.press("Backspace");
  for (let step = 0; step < 6 && (await selected.textContent()) !== "contact.txt"; step++) await input.press("j");
  await input.press("Enter");
  await expect(terminal.getByRole("region", { name: "~/contact.txt" })).toBeVisible();
  await expect(terminal.getByRole("button", { name: new RegExp(`${t.quit}$`) })).toBeVisible();
  await look();
  await input.press("q");
  await input.press("q");
  await expect(log).toBeVisible();

  // Every command and error; help line by line, since its lines join a command to its description.
  for (const line of LINES) await type(line);
  await expect(log).toContainText(commonText[locale].stack);
  for (const line of help(locale)) await expect(log.getByText(line, { exact: true })).toHaveCount(1);
  await look();

  // The windows the Terminal opens, each named in its line as its title bar names it; and the host's Lab message.
  await type("gero run nope");
  await expect(log.getByText(t.noProgram("nope"), { exact: true })).toBeVisible();
  await type("less ~/projects/web/hundo/README");
  await expect(log.getByText(t.openedReadme(d.readmeTitle("Hundo")), { exact: true })).toBeVisible();
  await type("view hundo");
  await expect(log.getByText(t.openedScreenshots(d.screenshotsTitle("Hundo")), { exact: true })).toBeVisible();
  await type("less README");
  await expect(log.getByText(t.openedReadme(d.readme), { exact: true })).toBeVisible();
  await type("gero");
  await expect(log.getByText(t.openedLab(d.lab), { exact: true })).toBeVisible();
  await type("sectors");
  await expect(log.getByText(t.openedSectors(d.sectors), { exact: true })).toBeVisible();
  await type("bitmap");
  await expect(log.getByText(t.openedBitmap(d.bitmap), { exact: true })).toBeVisible();
  await look();

  // Shut down, then restart: the shut-down screen, then the boot's log over the tube, its last line in the language.
  await menu(page, d.special).click();
  await page.getByRole("menuitem", { name: d.shutDown }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: d.shutDownButton }).click();
  const restart = page.getByRole("button", { name: new RegExp(bootText[locale].clickToRestart.replace(/[.]/g, "\\.")) });
  await expect(restart).toBeVisible();
  await look();
  await restart.click();
  // The log gives way to the desktop a moment after its last line: it is read the instant that line shows.
  const bootLog = await page.waitForFunction((last) => {
    const text = document.querySelector(".boot-log")?.textContent ?? "";
    return text.includes(last) ? text : false;
  }, bootText[locale].startingUp);
  // A line is a label padded to 12 characters and its value (app/os/boot/script.ts), or one run of words.
  for (const line of ((await bootLog.jsonValue()) as string).split("\n").flatMap((each) => [each.slice(0, 12), each.slice(12)])) {
    const text = line.trim();
    if (text && saysIn(text, OTHER[locale])) found.add(text);
  }
  await look();
  return [...found];
}

test.describe("the shell and the boot", () => {
  // The restart's boot plays only for a visitor who hasn't asked for less motion.
  test.use({ reducedMotion: "no-preference" });

  test("a French page shows the shell and the boot in French alone", async ({ page, context }) => {
    await setLanguage(context, "fr");
    expect(await walk(page, "fr")).toEqual([]);
  });

  test("an English page shows the shell and the boot in English alone", async ({ page, context }) => {
    await setLanguage(context, "en");
    expect(await walk(page, "en")).toEqual([]);
  });
});

test("lang fr in the Terminal redraws its log in French, the directory and the history kept", async ({ page, context }) => {
  await setLanguage(context, "en");
  await page.goto("/");
  await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "desktop");
  await page.getByRole("option", { name: "Terminal", exact: true }).dblclick();
  const input: Locator = window(page, "Terminal").getByLabel("Terminal input");
  await input.fill("cd projects && frobnicate");
  await input.press("Enter");
  await input.fill("lang fr");
  await input.press("Enter");
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  const log = window(page, "Terminal").getByRole("log", { name: shellUiText.fr.output });
  await expect(log).toContainText("Tapez help pour les commandes");
  await expect(log).not.toContainText("command not found");
  await expect(window(page, "Terminal").getByText("guest@jellycat:~/projects$", { exact: false }).first()).toBeVisible();
  // The history is the session's: ↑ brings back the last line typed.
  const french = window(page, "Terminal").getByLabel(shellUiText.fr.input);
  await french.press("ArrowUp");
  await expect(french).toHaveValue("lang fr");
  expect(await leftovers(page, "fr")).toEqual([]);
});
