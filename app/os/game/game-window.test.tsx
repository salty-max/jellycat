import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { SOLUTIONS } from "../../game/solutions";
import { Game } from "../../game/run";
import { GERO_ASSETS } from "../../lab/gero";
import { GeroModule, ModuleLoadError } from "../../lab/module";
import { LocaleContext } from "../../i18n/locale";
import { useWindows } from "../desktop/windows/store";
import { playCue } from "../sound/sound";
import { SectorsWindow } from "./game-window";

// The window against the real module in .cache/gero/ (scripts/gero-assets.mjs) and the real program, as the Lab's tests drive theirs:
// disk 1 played to the end with the keys, Undo, Start over, the picker, the pointer, the cues, the status's words, a game that fails.
vi.mock("../sound/sound", () => ({ playCue: vi.fn() }));

const CACHE = join(import.meta.dirname, "..", "..", "..", ".cache", "gero");
let wasm: Uint8Array<ArrayBuffer>;
beforeAll(async () => {
  wasm = new Uint8Array(await readFile(join(CACHE, GERO_ASSETS.wasm.file)));
});
beforeEach(() => vi.mocked(playCue).mockClear());

const KEYS: Record<string, string> = { U: "{ArrowUp}", D: "{ArrowDown}", L: "{ArrowLeft}", R: "{ArrowRight}" };
const play = (user: ReturnType<typeof userEvent.setup>, moves: string) => user.keyboard([...moves].map((letter) => KEYS[letter]).join(""));

function open(game = new Game(() => GeroModule.instantiate(wasm)), locale: "en" | "fr" = "en") {
  useWindows.getState().open({ id: "sectors", app: "sectors", size: { w: 536, h: 600 } });
  const user = userEvent.setup();
  const view = render(
    <LocaleContext value={locale}>
      <SectorsWindow windowId="sectors" makeGame={() => game} />
    </LocaleContext>,
  );
  return { user, game, ...view };
}
const info = () => document.querySelector(".app-info")!.textContent;
const status = () => screen.getByRole("status").textContent;
const ready = () => waitFor(() => expect(info()).not.toBe("--"));
const screenText = () => [...document.querySelectorAll(".game-row")].map((row) => row.textContent!.trimEnd());

describe("Sectors' window", () => {
  test("opens on disk 1 with the program's screen, announces nothing, and gives the screen the focus", async () => {
    open();
    expect(info()).toBe("--");
    await ready();
    expect(info()).toBe("Disk 1 of 121 of 19 written");
    expect(screenText().join("\n")).toContain("[@]");
    expect(status()).toBe("");
    expect(screen.getByRole("group", { name: "Screen" })).toHaveFocus();
    expect(playCue).not.toHaveBeenCalled();
  });

  test("the arrows play disk 1 to the end: a step each, the status's words after each move, two notes for the last", async () => {
    const { user } = open();
    await ready();
    await play(user, "D");
    expect(status()).toBe("Row 2, column 1. Free: down, right.");
    expect(info()).toContain("2 of 19 written");
    await play(user, SOLUTIONS[0]!.slice(1));
    expect(status()).toBe("Disk written.");
    expect(info()).toBe("Disk 1 of 1219 of 19 written");
    expect(vi.mocked(playCue).mock.calls.map(([cue]) => cue)).toEqual([...Array<string>(SOLUTIONS[0]!.length - 1).fill("step"), "done"]);
  });

  test("Enter on a written disk opens the next one, and on the last one goes back to disk 1", async () => {
    const { user } = open();
    await ready();
    await play(user, SOLUTIONS[0]!);
    await user.keyboard("{Enter}");
    expect(info()).toBe("Disk 2 of 121 of 18 written");
    expect(status()).toMatch(/^Row \d+, column \d+\. Free: /);
    await user.click(screen.getByRole("button", { name: "Disk 2" }));
    await user.click(await screen.findByRole("menuitemradio", { name: "Disk 12" }));
    expect(info()).toBe("Disk 12 of 121 of 47 written");
    await play(user, SOLUTIONS[11]!);
    expect(status()).toBe("Disk written.");
    await user.keyboard("{Enter}");
    expect(info()).toBe("Disk 1 of 121 of 19 written");
  });

  test("a refused move bumps and says where the head still stands; Backspace and Undo take a move back", async () => {
    const { user } = open();
    await ready();
    await play(user, "U");
    expect(vi.mocked(playCue).mock.lastCall).toEqual(["bump"]);
    expect(status()).toBe("Row 1, column 1. Free: down, right.");
    await play(user, "RR");
    expect(info()).toContain("3 of 19 written");
    await user.keyboard("{Backspace}");
    expect(info()).toContain("2 of 19 written");
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(info()).toContain("1 of 19 written");
    expect(status()).toBe("Row 1, column 1. Free: down, right.");
    // A press of a button with the pointer hands the keys back to the screen.
    expect(screen.getByRole("group", { name: "Screen" })).toHaveFocus();
  });

  test("Start over writes the disk's first sector again, and the picker loads the disk it names, with no cue", async () => {
    const { user } = open();
    await ready();
    await play(user, "DDD");
    vi.mocked(playCue).mockClear();
    await user.click(screen.getByRole("button", { name: "Start over" }));
    expect(info()).toBe("Disk 1 of 121 of 19 written");
    await user.click(screen.getByRole("button", { name: "Disk 1" }));
    const items = await screen.findAllByRole("menuitemradio");
    expect(items).toHaveLength(12);
    expect(screen.getByRole("menuitemradio", { name: "Disk 1" })).toHaveAttribute("aria-checked", "true");
    await user.click(items[4]!);
    expect(info()).toBe("Disk 5 of 121 of 32 written");
    expect(screen.getByRole("button", { name: "Disk 5" })).toBeInTheDocument();
    expect(playCue).not.toHaveBeenCalled();
  });

  test("a press on a sector in line with the head runs it there", async () => {
    open();
    await ready();
    const rows = document.querySelector(".game-rows")!;
    // 400 by 140 pixels: a character is 10 by 10. Disk 1's first sector stands at column 10, row 3; the next along the row, four on.
    vi.spyOn(rows, "getBoundingClientRect").mockReturnValue({ left: 0, top: 0, width: 400, height: 140, right: 400, bottom: 140, x: 0, y: 0, toJSON: () => ({}) });
    fireEvent.pointerDown(screen.getByRole("group", { name: "Screen" }), { clientX: 10 * 14 + 5, clientY: 35, pointerType: "touch" });
    expect(info()).toContain("2 of 19 written");
    expect(status()).toMatch(/^Row 1, column 2\. Free: /);
    expect(vi.mocked(playCue).mock.lastCall).toEqual(["step"]);
    // A press on a gap is a bump.
    fireEvent.pointerDown(screen.getByRole("group", { name: "Screen" }), { clientX: 5, clientY: 5, pointerType: "touch" });
    expect(vi.mocked(playCue).mock.lastCall).toEqual(["bump"]);
  });

  test("Esc closes the window, but a menu's own Esc only closes the menu", async () => {
    const { user } = open();
    await ready();
    await user.click(screen.getByRole("button", { name: "Disk 1" }));
    await screen.findAllByRole("menuitemradio");
    await user.keyboard("{Escape}");
    expect(useWindows.getState().windows.sectors).toBeDefined();
    screen.getByRole("group", { name: "Screen" }).focus();
    await user.keyboard("{Escape}");
    expect(useWindows.getState().windows.sectors).toBeUndefined();
  });

  test("a second open takes the focus back to the screen", async () => {
    const { user } = open();
    await ready();
    await user.click(screen.getByRole("button", { name: "Undo" }));
    screen.getByRole("button", { name: "Start over" }).focus();
    act(() => useWindows.getState().open({ id: "sectors", app: "sectors", size: { w: 536, h: 600 } }));
    expect(screen.getByRole("group", { name: "Screen" })).toHaveFocus();
  });

  test("says the words in French", async () => {
    const { user } = open(undefined, "fr");
    await waitFor(() => expect(info()).not.toBe("--"));
    expect(info()).toBe("Disque 1 sur 121 écrit sur 19");
    await play(user, "D");
    expect(status()).toBe("Ligne 2, colonne 1. Libres\u00a0: bas, droite.");
    expect(screen.getByRole("button", { name: "Annuler" })).toBeInTheDocument();
    await play(user, SOLUTIONS[0]!.slice(1));
    expect(status()).toBe("Disque écrit.");
  });

  test("frees the game when the window goes", async () => {
    const { game, unmount } = open();
    await ready();
    const close = vi.spyOn(game, "close");
    unmount();
    expect(close).toHaveBeenCalled();
    expect(game.isOpen).toBe(false);
  });
});

describe("a game that fails", () => {
  test("a module that can't load is said plainly, and Start over tries again", async () => {
    let tries = 0;
    const game = new Game(() => (tries++ === 0 ? Promise.reject(new ModuleLoadError("down")) : GeroModule.instantiate(wasm)));
    const { user } = open(game);
    await waitFor(() => expect(status()).toBe("could not load the game"));
    expect(info()).toBe("--");
    await user.click(screen.getByRole("button", { name: "Start over" }));
    await ready();
    expect(info()).toBe("Disk 1 of 121 of 19 written");
    // A reload the visitor asked for says where the head stands.
    expect(status()).toBe("Row 1, column 1. Free: down, right.");
  });

  test("a program that does not build says so in the status", async () => {
    const game = new Game(() => GeroModule.instantiate(wasm), { program: [{ name: "sectors.gr", text: "def main(\n" }] });
    open(game);
    await waitFor(() => expect(status()).toBe("build failed"));
    expect(info()).toBe("--");
  });

  test("a program that faults is said, and Start over opens it again", async () => {
    const game = new Game(() => GeroModule.instantiate(wasm), { turnCap: 3 });
    const { user } = open(game);
    await waitFor(() => expect(status()).toBe("the program did not answer"));
    await user.click(screen.getByRole("button", { name: "Start over" }));
    await waitFor(() => expect(status()).toBe("the program did not answer"));
  });
});
