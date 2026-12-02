import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import sharp from "sharp";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LocaleContext } from "../../i18n/locale";
import { openBitmap } from "../desktop/apps/launch";
import { framed } from "../desktop/windows/geometry";
import { useWindows } from "../desktop/windows/store";
import { BitmapApp } from "./bitmap-app";
import { BitmapWindow } from "./bitmap-window";
import { useBitmap } from "./commands";
import { BODY } from "./layout";
import { rowPath } from "./model";
import { newSession, type Session } from "./session";

// Bitmap's window in jsdom: the pointer and the keys on the surface, the radio groups, the status, Undo, File's and Edit's commands, and
// the drawing kept between two opens. jsdom lays nothing out: the surface's box is at 0,0, so a pixel x is at 2 + 4x (the frame, then 4x).

const at = (x: number, y: number, scale = 4) => ({ clientX: 2 + x * scale + 1, clientY: 2 + y * scale + 1 });
const surface = () => screen.getByRole("application", { name: "Drawing, 128 by 96" });
const row = (y: number) => surface().querySelectorAll("path")[y]!.getAttribute("d") ?? "";
const info = () => [...document.querySelector(".app-info")!.children].map((child) => child.textContent);
const status = () => screen.getByRole("status").textContent;

let session: Session;

function open(locale: "en" | "fr" = "en", desk = { w: 1280, h: 800 }) {
  act(() => {
    useWindows.getState().setDesk(desk);
    openBitmap();
  });
  return render(
    <LocaleContext value={locale}>
      <BitmapWindow windowId="bitmap" session={session} />
    </LocaleContext>,
  );
}

beforeEach(() => {
  session = newSession();
});
afterEach(() => vi.restoreAllMocks());

describe("the window", () => {
  it("shows the tool and the pattern, the cursor's place, the two radio groups and the surface at 4x", () => {
    open();
    expect(info()).toEqual(["Pencil, Ink", "x 64, y 48"]);
    const tools = screen.getByRole("radiogroup", { name: "Tools" });
    expect(within(tools).getAllByRole("radio").map((radio) => radio.textContent)).toEqual(["Pencil", "Eraser", "Line", "Box", "Fill"]);
    expect(within(tools).getByRole("radio", { name: "Pencil" })).toHaveAttribute("aria-checked", "true");
    const patterns = screen.getByRole("radiogroup", { name: "Patterns" });
    expect(within(patterns).getAllByRole("radio").map((radio) => radio.getAttribute("aria-label"))).toEqual(["Ink", "Paper", "Checks", "Dots", "Diagonal", "Stripes"]);
    expect(surface()).toHaveAttribute("width", "512");
    expect(surface()).toHaveAttribute("viewBox", "0 0 128 96");
    expect(surface()).toHaveAttribute("tabindex", "0");
    expect(surface().querySelectorAll("path")).toHaveLength(96);
    expect(surface()).toHaveAttribute("aria-describedby", screen.getByRole("status").id);
    expect(status()).toBe("");
  });

  it("speaks French on a French page", () => {
    open("fr");
    expect(info()).toEqual(["Crayon, Encre", "x 64, y 48"]);
    expect(screen.getByRole("application", { name: "Dessin, 128 sur 96" })).toBeInTheDocument();
    expect(within(screen.getByRole("radiogroup", { name: "Outils" })).getAllByRole("radio").map((radio) => radio.textContent)).toEqual(["Crayon", "Gomme", "Ligne", "Cadre", "Remplir"]);
    expect(within(screen.getByRole("radiogroup", { name: "Motifs" })).getAllByRole("radio").map((radio) => radio.getAttribute("aria-label"))).toEqual(["Encre", "Papier", "Damier", "Points", "Diagonales", "Rayures"]);
  });

  it("draws at 3x on the smallest desktop, and at 4x again once the window is made large enough", () => {
    open("en", { w: 768, h: 474 });
    expect(useWindows.getState().windows.bitmap).toMatchObject(framed(BODY.small.w, BODY.small.h));
    expect(surface()).toHaveAttribute("width", "384");
    act(() => useWindows.getState().resizeTo("bitmap", framed(BODY.large.w, BODY.large.h).w, framed(BODY.large.w, BODY.large.h).h));
    expect(surface()).toHaveAttribute("width", "512");
  });
});

describe("the pointer", () => {
  it("draws a stroke with the pencil, a line between each two samples, and moves the place on the info line", () => {
    open();
    fireEvent.pointerDown(surface(), { ...at(10, 5), pointerId: 1, button: 0, pointerType: "mouse" });
    fireEvent.pointerMove(surface(), { ...at(20, 5), pointerId: 1, pointerType: "mouse" });
    fireEvent.pointerUp(surface(), { ...at(20, 5), pointerId: 1, pointerType: "mouse" });
    expect(row(5)).toBe("M10 5h11v1h-11z");
    expect(info()[1]).toBe("x 20, y 5");
    expect(useBitmap.getState().canUndo).toBe(true);
  });

  it("draws a box from where it went down to where it went up, the outline following as it moves", () => {
    open();
    fireEvent.click(screen.getByRole("radio", { name: "Box" }));
    fireEvent.pointerDown(surface(), { ...at(2, 2), pointerId: 1, button: 0, pointerType: "pen" });
    fireEvent.pointerMove(surface(), { ...at(40, 30), pointerId: 1, pointerType: "pen" });
    expect(row(30)).toBe("M2 30h39v1h-39z");
    fireEvent.pointerMove(surface(), { ...at(6, 4), pointerId: 1, pointerType: "pen" });
    fireEvent.pointerUp(surface(), { ...at(6, 4), pointerId: 1, pointerType: "pen" });
    expect(row(30)).toBe("");
    expect(row(2)).toBe("M2 2h5v1h-5z");
    expect(row(3)).toBe("M2 3h1v1h-1zM6 3h1v1h-1z");
  });

  it("fills with a tap, in the pattern picked", () => {
    open();
    fireEvent.click(screen.getByRole("radio", { name: "Fill" }));
    fireEvent.click(screen.getByRole("radio", { name: "Stripes" }));
    fireEvent.pointerDown(surface(), { ...at(50, 50), pointerId: 3, pointerType: "touch" });
    fireEvent.pointerUp(surface(), { ...at(50, 50), pointerId: 3, pointerType: "touch" });
    expect(row(0)).toBe("M0 0h128v1h-128z");
    expect(row(1)).toBe("");
    expect(info()[0]).toBe("Fill, Stripes");
  });

  it("ignores a mouse's other buttons and a press on the frame", () => {
    open();
    fireEvent.pointerDown(surface(), { ...at(10, 10), pointerId: 1, button: 2, pointerType: "mouse" });
    fireEvent.pointerDown(surface(), { clientX: 1, clientY: 1, pointerId: 1, button: 0, pointerType: "mouse" });
    expect(row(10)).toBe("");
    expect(row(0)).toBe("");
  });
});

describe("the keys", () => {
  it("move the cursor a pixel (Shift, 8), lay a pixel with Space, and say where the cursor is and what is under it", async () => {
    const user = userEvent.setup();
    open();
    surface().focus();
    await user.keyboard("{ArrowRight}");
    expect(info()[1]).toBe("x 65, y 48");
    await user.keyboard("{Shift>}{ArrowDown}{/Shift}");
    expect(info()[1]).toBe("x 65, y 56");
    await user.keyboard(" ");
    expect(row(56)).toBe("M65 56h1v1h-1z");
    expect(status()).toBe("x 65, y 56, ink");
    // The cursor shows, inverted: paper on the ink it stands on.
    const cursor = surface().querySelector("rect")!;
    expect(cursor).toHaveAttribute("visibility", "visible");
    expect(cursor).toHaveAttribute("data-on", "ink");
    await user.keyboard("{ArrowLeft}");
    await waitFor(() => expect(status()).toBe("x 64, y 56, paper"));
    expect(cursor).toHaveAttribute("data-on", "paper");
  });

  it("stop at the edges", async () => {
    const user = userEvent.setup();
    session.cursor = { x: 1, y: 94 };
    open();
    surface().focus();
    await user.keyboard("{Shift>}{ArrowLeft}{ArrowDown}{/Shift}");
    expect(info()[1]).toBe("x 0, y 95");
  });

  it("draw a line corner to corner, Esc dropping a first corner, then Esc closing the window", async () => {
    const user = userEvent.setup();
    session.tool = "line";
    session.cursor = { x: 10, y: 10 };
    open();
    surface().focus();
    await user.keyboard(" ");
    expect(status()).toBe("first corner: x 10, y 10");
    await user.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}");
    expect(row(10)).toBe("M10 10h4v1h-4z");
    await user.keyboard("{Enter}");
    expect(status()).toBe("x 13, y 10, ink");
    expect(useBitmap.getState().canUndo).toBe(true);
    await user.keyboard(" {ArrowDown}{ArrowDown}");
    expect(row(12)).toBe("M13 12h1v1h-1z");
    await user.keyboard("{Escape}");
    expect(status()).toBe("corner dropped");
    expect(row(12)).toBe("");
    expect(useWindows.getState().windows.bitmap).toBeDefined();
    await user.keyboard("{Escape}");
    expect(useWindows.getState().windows.bitmap).toBeUndefined();
  });

  it("fill and erase at the cursor; Ctrl+Z and ⌘Z undo, from anywhere in the window", async () => {
    const user = userEvent.setup();
    session.tool = "fill";
    open();
    surface().focus();
    await user.keyboard(" ");
    expect(row(0)).toBe("M0 0h128v1h-128z");
    await user.click(screen.getByRole("radio", { name: "Eraser" }));
    surface().focus();
    await user.keyboard(" ");
    expect(row(48)).toBe("M0 48h62v1h-62zM66 48h62v1h-62z");
    await user.keyboard("{Control>}z{/Control}");
    expect(row(48)).toBe("M0 48h128v1h-128z");
    screen.getByRole("radio", { name: "Eraser" }).focus();
    await user.keyboard("{Meta>}z{/Meta}");
    expect(row(0)).toBe("");
    expect(useBitmap.getState().canUndo).toBe(false);
  });

  it("move through each radio group with the arrows, round from the last to the first, and say the change", async () => {
    const user = userEvent.setup();
    open();
    screen.getByRole("radio", { name: "Pencil" }).focus();
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("radio", { name: "Fill" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "Fill" })).toHaveFocus();
    expect(screen.getByRole("radio", { name: "Fill" })).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("radio", { name: "Pencil" })).toHaveAttribute("tabindex", "-1");
    expect(status()).toBe("Fill, Ink");
    screen.getByRole("radio", { name: "Ink" }).focus();
    await user.keyboard("{ArrowRight}{ArrowDown}");
    expect(screen.getByRole("radio", { name: "Checks" })).toHaveAttribute("aria-checked", "true");
    expect(info()[0]).toBe("Fill, Checks");
  });

  it("Ctrl+Z in the middle of a stroke does nothing: the stroke ends as one step, and Undo takes it back alone", () => {
    open();
    fireEvent.click(screen.getByRole("radio", { name: "Fill" }));
    fireEvent.click(screen.getByRole("radio", { name: "Stripes" }));
    fireEvent.pointerDown(surface(), { ...at(0, 0), pointerId: 1, pointerType: "touch" });
    fireEvent.pointerUp(surface(), { ...at(0, 0), pointerId: 1, pointerType: "touch" });
    fireEvent.click(screen.getByRole("radio", { name: "Pencil" }));
    fireEvent.click(screen.getByRole("radio", { name: "Ink" }));
    fireEvent.pointerDown(surface(), { ...at(10, 50), pointerId: 2, button: 0, pointerType: "mouse" });
    fireEvent.keyDown(surface(), { key: "z", ctrlKey: true });
    fireEvent.pointerMove(surface(), { ...at(20, 50), pointerId: 2, pointerType: "mouse" });
    fireEvent.pointerUp(surface(), { ...at(20, 50), pointerId: 2, pointerType: "mouse" });
    expect(row(0)).toBe("M0 0h128v1h-128z");
    expect(row(50)).toBe("M10 50h11v1h-11z");
    fireEvent.keyDown(surface(), { key: "z", ctrlKey: true });
    expect(row(50)).toBe("");
    expect(row(0)).toBe("M0 0h128v1h-128z");
    fireEvent.keyDown(surface(), { key: "z", metaKey: true });
    expect(row(0)).toBe("");
  });

  it("keep out of the radio groups' way: letters do nothing", async () => {
    const user = userEvent.setup();
    open();
    surface().focus();
    await user.keyboard("bel");
    expect(info()[0]).toBe("Pencil, Ink");
    expect(row(48)).toBe("");
  });
});

describe("the menus' commands", () => {
  it("are there while the window is open: New clears and Undo brings it back", () => {
    const view = open();
    const commands = useBitmap.getState().commands!;
    fireEvent.click(screen.getByRole("radio", { name: "Fill" }));
    fireEvent.pointerDown(surface(), { ...at(5, 5), pointerId: 1, pointerType: "touch" });
    act(() => commands.clear());
    expect(row(5)).toBe("");
    act(() => commands.undo());
    expect(row(5)).toBe("M0 5h128v1h-128z");
    view.unmount();
    expect(useBitmap.getState().commands).toBeNull();
  });

  it("Save as PNG downloads bitmap.png, a PNG", async () => {
    const url = vi.fn<(blob: Blob) => string>(() => "blob:bitmap");
    URL.createObjectURL = url as unknown as typeof URL.createObjectURL;
    URL.revokeObjectURL = vi.fn();
    const clicked = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toBe("bitmap.png");
      expect(this.href).toBe("blob:bitmap");
    });
    open();
    act(() => useBitmap.getState().commands!.save());
    await waitFor(() => expect(clicked).toHaveBeenCalledTimes(1));
    const blob = url.mock.calls[0]![0];
    expect(blob.type).toBe("image/png");
    expect([...new Uint8Array(await blob.arrayBuffer()).subarray(1, 4)].map((byte) => String.fromCharCode(byte)).join("")).toBe("PNG");
  });

  it("Save as PNG with a corner waiting saves the drawing as it stands, the preview left out", async () => {
    const user = userEvent.setup();
    const url = vi.fn<(blob: Blob) => string>(() => "blob:bitmap");
    URL.createObjectURL = url as unknown as typeof URL.createObjectURL;
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    session.tool = "line";
    open();
    // jsdom computes no stylesheet: the surface's paper and ink are given here, as green's.
    surface().style.backgroundColor = "rgb(51, 255, 102)";
    surface().style.color = "rgb(3, 18, 8)";
    /** The colour of a pixel of the drawing in the last file saved (its top-left at 4x). */
    const saved = async (x: number, y: number) => {
      const png = Buffer.from(await url.mock.lastCall![0].arrayBuffer());
      const { data, info: size } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      const at = (y * 4 * size.width + x * 4) * 3;
      return [...data.subarray(at, at + 3)];
    };
    surface().focus();
    await user.keyboard(" {ArrowRight}{ArrowRight}{ArrowRight}");
    expect(row(48)).toBe("M64 48h4v1h-4z");
    act(() => useBitmap.getState().commands!.save());
    await waitFor(() => expect(url).toHaveBeenCalledTimes(1));
    expect(await saved(66, 48)).toEqual([51, 255, 102]);
    // The corner still waits: Enter sets the second, and the line is in the drawing and in the next file.
    await user.keyboard("{Enter}");
    expect(row(48)).toBe("M64 48h4v1h-4z");
    act(() => useBitmap.getState().commands!.save());
    await waitFor(() => expect(url).toHaveBeenCalledTimes(2));
    expect(await saved(66, 48)).toEqual([3, 18, 8]);
  });

  it("Copy writes the PNG to the clipboard; where the browser refuses, the status says so", async () => {
    const write = vi.fn<(items: unknown[]) => Promise<void>>(() => Promise.resolve());
    class Item {
      constructor(readonly items: Record<string, Promise<Blob>>) {}
    }
    vi.stubGlobal("ClipboardItem", Item);
    Object.defineProperty(navigator, "clipboard", { value: { write }, configurable: true });
    open();
    act(() => useBitmap.getState().commands!.copy());
    const item = write.mock.calls[0]![0][0] as Item;
    expect((await item.items["image/png"]!).type).toBe("image/png");
    expect(status()).toBe("");
    write.mockImplementationOnce(() => Promise.reject(new DOMException("denied", "NotAllowedError")));
    act(() => useBitmap.getState().commands!.copy());
    await waitFor(() => expect(status()).toBe("the browser did not allow the copy"));
    vi.unstubAllGlobals();
  });

  it("Copy with no clipboard for pictures says so too", async () => {
    vi.stubGlobal("ClipboardItem", undefined);
    open("fr");
    act(() => useBitmap.getState().commands!.copy());
    await waitFor(() => expect(status()).toBe("le navigateur n'a pas autorisé la copie"));
    vi.unstubAllGlobals();
  });
});

describe("what lasts", () => {
  it("the drawing, the tool and the pattern stay while the page does: a window closed and opened again shows them", () => {
    const first = open();
    fireEvent.click(screen.getByRole("radio", { name: "Box" }));
    fireEvent.click(screen.getByRole("radio", { name: "Dots" }));
    fireEvent.pointerDown(surface(), { ...at(3, 3), pointerId: 1, pointerType: "mouse", button: 0 });
    fireEvent.pointerUp(surface(), { ...at(9, 9), pointerId: 1, pointerType: "mouse" });
    const drawn = row(3);
    expect(drawn).toBe(rowPath(session.drawing.bits, 3));
    first.unmount();
    open();
    expect(row(3)).toBe(drawn);
    expect(info()[0]).toBe("Box, Dots");
  });

  it("a corner waiting when the window closes is dropped", async () => {
    const user = userEvent.setup();
    session.tool = "box";
    const first = open();
    surface().focus();
    await user.keyboard(" {ArrowRight}{ArrowRight}");
    first.unmount();
    expect(session.drawing.drawing).toBe(false);
    expect(session.drawing.canUndo).toBe(false);
    open();
    expect(row(48)).toBe("");
  });
});

describe("the registry's entry", () => {
  it("says so plainly when the window's code could not be loaded", async () => {
    render(<BitmapApp windowId="bitmap" load={() => Promise.reject(new Error("offline"))} />);
    expect(await screen.findByText("could not load Bitmap")).toBeInTheDocument();
  });
});
