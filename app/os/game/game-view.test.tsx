import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { LocaleContext } from "../../i18n/locale";
import { GameView, type GameViewProps } from "./game-view";
import { said as saying } from "./describe";
import { DISK_3, DISK_3_SOLUTION, sampleFrame } from "./sample-frame";

// The window's view, drawn from a made-up frame: the screen's rows as DOM text with their attributes, the info line, the status's
// words, the keys and the pointer, the picker. No module: the window's own test (game-window.test.tsx) plays the real program.

// Five moves from the start (1,2): the head stands on row 2, column 2, six sectors of 22 written.
const frame = sampleFrame({ ...DISK_3, moves: "DLUUR" });
const handlers = () => ({ onPress: vi.fn(), onPointer: vi.fn(), onLoad: vi.fn(), onUndo: vi.fn(), onStartOver: vi.fn(), onEscape: vi.fn() });
const props = (extra: Partial<GameViewProps> = {}): GameViewProps => ({ frame, said: saying(frame.state), turn: 1, ...handlers(), ...extra });
const view = (extra: Partial<GameViewProps> = {}, locale: "en" | "fr" = "en") =>
  render(
    <LocaleContext value={locale}>
      <GameView {...props(extra)} />
    </LocaleContext>,
  );
const rows = (container: HTMLElement) => [...container.querySelectorAll(".game-row")];

describe("the screen", () => {
  test("is 14 rows of 40 characters, hidden from screen readers, in a group the keys play", () => {
    const { container } = view();
    const lines = rows(container).map((row) => row.textContent);
    expect(lines).toHaveLength(14);
    expect(lines.every((line) => line!.length === 40)).toBe(true);
    expect(container.querySelector(".game-rows")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("group", { name: "Screen" })).toHaveAttribute("tabindex", "0");
    expect(lines.join("\n")).toContain("[@]");
  });

  test("draws a run of inverse as one span, a bad sector dim, and plain text bare", () => {
    const { container } = view();
    const spans = [...container.querySelectorAll(".game-inv")];
    expect(spans.length).toBeGreaterThan(0);
    expect(spans.every((span) => span.textContent!.trim() === "")).toBe(true);
    const dim = [...container.querySelectorAll(".game-dim")];
    expect(dim.map((span) => span.textContent)).toEqual(["###", "###"]);
    // The head is plain: `[@]` is a text node of its row, not a span.
    expect(container.querySelectorAll("span.game-inv, span.game-dim")).toHaveLength(spans.length + dim.length);
  });

  test("draws inverse and dim together as the dim tone's block", () => {
    const both = { ...frame, rows: frame.rows.map((row, y) => (y === 0 ? "XY".padEnd(40, " ") : row)), attrs: Uint8Array.from(frame.attrs) };
    both.attrs[0] = 3;
    const { container } = view({ frame: both });
    expect(container.querySelector(".game-row .game-inv.game-dim")?.textContent).toBe("X");
  });

  test("draws only the rows that changed", () => {
    const { container, rerender } = view();
    const before = rows(container);
    // Watches each row's own nodes: a row drawn again has its children replaced, one that wasn't isn't touched.
    const touched = new Set<Element>();
    const observer = new MutationObserver(() => {});
    before.forEach((row) => observer.observe(row, { childList: true, subtree: true, characterData: true, attributes: true }));
    const next = sampleFrame({ ...DISK_3, moves: "DLUURU" });
    rerender(
      <LocaleContext value="en">
        <GameView {...props({ frame: next })} />
      </LocaleContext>,
    );
    for (const record of observer.takeRecords()) touched.add((record.target.nodeType === 3 ? record.target.parentElement! : (record.target as Element)).closest(".game-row")!);
    observer.disconnect();
    expect(rows(container)).toEqual(before);
    // The head goes up a sector: its old row, the join between and its new row change, not all fourteen.
    expect(touched.size).toBeGreaterThan(0);
    expect(touched.size).toBeLessThanOrEqual(3);
  });

  test("is empty before the program has run, the info line `-` on both sides", () => {
    const { container } = view({ frame: null, said: null });
    expect(rows(container).every((row) => row.textContent === " ".repeat(40))).toBe(true);
    expect(container.querySelector(".app-info")).toHaveTextContent("--");
    expect(screen.getByRole("button", { name: "-" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Undo" })).toBeDisabled();
  });
});

describe("the info line and the status", () => {
  test("say the disk and the count, and where the head stands and where it can go", () => {
    const { container } = view();
    expect(container.querySelector(".app-info")).toHaveTextContent("Disk 3 of 126 of 22 written");
    expect(screen.getByRole("status")).toHaveTextContent("Row 2, column 2. Free: up, right.");
  });

  test("say it in French, with its no-break space before the colon and a plural count", () => {
    const { container } = view({}, "fr");
    expect(container.querySelector(".app-info")).toHaveTextContent("Disque 3 sur 126 écrits sur 22");
    expect(screen.getByRole("status").textContent).toBe("Ligne 2, colonne 2. Libres\u00a0: haut, droite.");
    expect(screen.getByRole("group", { name: "Écran" })).toBeInTheDocument();
  });

  test("say no way out, a written disk, and nothing before a move", () => {
    const stuck = sampleFrame({ width: 3, height: 2, bad: [[1, 0], [1, 1]], start: [0, 0], moves: "D" });
    expect(stuck.state.free).toEqual([]);
    const { rerender } = view({ frame: stuck, said: saying(stuck.state) });
    expect(screen.getByRole("status")).toHaveTextContent("Row 2, column 1. Free: none.");
    const done = sampleFrame({ ...DISK_3, moves: DISK_3_SOLUTION });
    expect(done.state.done).toBe(true);
    rerender(
      <LocaleContext value="en">
        <GameView {...props({ frame: done, said: saying(done.state) })} />
      </LocaleContext>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Disk written.");
    rerender(
      <LocaleContext value="en">
        <GameView {...props({ said: null })} />
      </LocaleContext>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("");
  });

  test("say plainly that the game could not load, or why it stopped", () => {
    const { rerender } = view({ frame: null, said: null, failed: true });
    expect(screen.getByRole("status")).toHaveTextContent("could not load the game");
    rerender(
      <LocaleContext value="fr">
        <GameView {...props({ said: { kind: "stopped", fault: { kind: "faulted", ip: 0x123, vector: 1 } } })} />
      </LocaleContext>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("erreur à l'adresse $0123");
  });
});

describe("the keys and the pointer", () => {
  test("the arrows move, Backspace undoes, Enter and Space act; other keys and chords are left alone", async () => {
    const h = handlers();
    view(h);
    const group = screen.getByRole("group", { name: "Screen" });
    group.focus();
    const user = userEvent.setup();
    await user.keyboard("{ArrowUp}{ArrowDown}{ArrowLeft}{ArrowRight}{Backspace}{Enter} a{Control>}{ArrowUp}{/Control}");
    expect(h.onPress.mock.calls.map(([key]) => key)).toEqual(["up", "down", "left", "right", "back", "action", "action"]);
  });

  test("a press on a character sends its column and row, from the rows' own box", () => {
    const h = handlers();
    const { container } = view(h);
    // A box of 400 by 448 pixels: a character is 10 by 32.
    vi.spyOn(container.querySelector(".game-rows")!, "getBoundingClientRect").mockReturnValue({ left: 100, top: 50, width: 400, height: 448, right: 500, bottom: 498, x: 100, y: 50, toJSON: () => ({}) });
    fireEvent.pointerDown(screen.getByRole("group", { name: "Screen" }), { clientX: 154, clientY: 50 + 3 * 32 + 5, pointerType: "touch" });
    expect(h.onPointer).toHaveBeenCalledWith({ col: 5, row: 3 });
    // The padding around the rows is no character.
    fireEvent.pointerDown(screen.getByRole("group", { name: "Screen" }), { clientX: 90, clientY: 60, pointerType: "touch" });
    expect(h.onPointer).toHaveBeenCalledTimes(1);
  });

  test("Esc closes from anywhere in the window", async () => {
    const h = handlers();
    view(h);
    await userEvent.setup().click(screen.getByRole("button", { name: "Undo" }));
    await userEvent.keyboard("{Escape}");
    expect(h.onEscape).toHaveBeenCalledTimes(1);
  });
});

describe("the row of buttons", () => {
  test("Undo and Start over call back, and Start over is the default button", async () => {
    const h = handlers();
    view(h);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Undo" }));
    await user.click(screen.getByRole("button", { name: "Start over" }));
    expect(h.onUndo).toHaveBeenCalledTimes(1);
    expect(h.onStartOver).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Start over" })).toHaveAttribute("data-default");
    expect(screen.getByRole("button", { name: "Undo" })).not.toHaveAttribute("data-default");
  });

  test("the picker lists the 12 disks, the open one marked, and loads the one picked (from 0)", async () => {
    const h = handlers();
    view(h);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Disk 3" }));
    const items = await screen.findAllByRole("menuitemradio");
    expect(items.map((item) => item.textContent)).toEqual(Array.from({ length: 12 }, (_, n) => `Disk ${n + 1}`));
    expect(within(document.body).getByRole("menuitemradio", { name: "Disk 3" })).toHaveAttribute("aria-checked", "true");
    await user.click(items[6]!);
    expect(h.onLoad).toHaveBeenCalledWith(6);
  });

  test("says the buttons in French", () => {
    view({}, "fr");
    expect(screen.getByRole("button", { name: "Annuler" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Recommencer" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Disque 3" })).toBeInTheDocument();
  });
});
