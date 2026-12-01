import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useSettings } from "../../../core/settings";
import { useWindows } from "../windows/store";
import { DesktopSurface } from "./surface";

const option = (name: string) => screen.getByRole("option", { name });

test("a click selects, and a second click opens", async () => {
  const onOpen = vi.fn();
  render(<DesktopSurface onOpen={onOpen} />);
  await userEvent.click(option("Projects"));
  expect(option("Projects")).toHaveAttribute("aria-selected", "true");
  expect(onOpen).not.toHaveBeenCalled();
  await userEvent.click(option("Projects"));
  expect(onOpen).toHaveBeenCalledExactlyOnceWith("projects");
});

test("a double click opens once", async () => {
  const onOpen = vi.fn();
  render(<DesktopSurface onOpen={onOpen} />);
  await userEvent.dblClick(option("Readme"));
  expect(onOpen).toHaveBeenCalledExactlyOnceWith("readme");
});

test("a double click on an icon that is already selected opens it once", async () => {
  const onOpen = vi.fn();
  render(<DesktopSurface onOpen={onOpen} />);
  await userEvent.click(option("Readme"));
  await userEvent.dblClick(option("Readme"));
  expect(onOpen).toHaveBeenCalledOnce();
});

test("a held Enter opens once", async () => {
  const onOpen = vi.fn();
  render(<DesktopSurface onOpen={onOpen} />);
  await userEvent.tab();
  await userEvent.keyboard("{Enter>3/}");
  expect(onOpen).toHaveBeenCalledOnce();
});

test("Enter opens the focused icon", async () => {
  const onOpen = vi.fn();
  render(<DesktopSurface onOpen={onOpen} />);
  await userEvent.tab();
  await userEvent.keyboard("{Enter}");
  expect(onOpen).toHaveBeenCalledExactlyOnceWith("hd");
});

test("the arrows move between icons, and stop at the ends", async () => {
  render(<DesktopSurface onOpen={() => {}} />);
  await userEvent.tab();
  await userEvent.keyboard("{ArrowUp}");
  expect(option("Jelly HD")).toHaveFocus();
  await userEvent.keyboard("{ArrowDown}{ArrowDown}");
  expect(option("Readme")).toHaveFocus();
  expect(option("Readme")).toHaveAttribute("aria-selected", "true");
  expect(option("Projects")).toHaveAttribute("aria-selected", "false");
  await userEvent.keyboard("{End}{ArrowDown}");
  expect(option("Trash")).toHaveFocus();
});

test("letters typed select the icon whose name starts with them, and the focus moves with it", async () => {
  render(<DesktopSurface onOpen={() => {}} />);
  await userEvent.tab();
  await userEvent.keyboard("t");
  expect(option("Terminal")).toHaveFocus();
  expect(option("Terminal")).toHaveAttribute("aria-selected", "true");
  await userEvent.keyboard("t");
  expect(option("Trash")).toHaveFocus();
  await userEvent.keyboard("{Home}");
  await userEvent.keyboard("se");
  expect(option("Sectors")).toHaveFocus();
  // A shortcut is no letter, and the arrows keep their job.
  await userEvent.keyboard("{Control>}r{/Control}");
  expect(option("Sectors")).toHaveFocus();
  await userEvent.keyboard("{ArrowUp}");
  expect(option("Contact")).toHaveFocus();
});

test("only one icon is a tab stop", () => {
  render(<DesktopSurface onOpen={() => {}} />);
  expect(screen.getAllByRole("option").filter((o) => o.tabIndex === 0)).toHaveLength(1);
});

test("a click on the bare desktop deselects", async () => {
  const { container } = render(<DesktopSurface onOpen={() => {}} />);
  await userEvent.click(option("Terminal"));
  await userEvent.click(container.firstElementChild!);
  expect(screen.queryByRole("option", { selected: true })).toBeNull();
});

test("a selected icon is inverted: its inside drawn in the phosphor (its label's inverse video is desktop.css's, on data-selected)", async () => {
  render(<DesktopSurface onOpen={() => {}} />);
  await userEvent.click(option("Trash"));
  expect(option("Trash")).toHaveAttribute("data-selected", "true");
  expect(option("Trash").querySelector("path")).toHaveAttribute("fill", "currentColor");
  expect(option("Jelly HD")).toHaveAttribute("data-selected", "false");
  expect(option("Jelly HD").querySelector("path")).toHaveAttribute("fill", "var(--phosphor-bg)");
});

describe("on the icon grid", () => {
  // A 1280x800 screen's desktop: ten columns of 128px, six rows of 112px, the icons in the rightmost column but Contact, at the next
  // column's top (icon-grid.ts).
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(1280);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(754);
  });
  afterEach(() => vi.restoreAllMocks());
  const at = (name: string) => ({ right: option(name).style.right, top: option(name).style.top });
  /** A press on an icon, moved by (dx, dy) in ten steps, and let go. */
  function drag(name: string, dx: number, dy: number, { release = true } = {}) {
    const icon = option(name);
    fireEvent.pointerDown(icon, { button: 0, buttons: 1, pointerId: 1, clientX: 1200, clientY: 300 });
    for (let step = 1; step <= 10; step++) fireEvent.pointerMove(icon, { buttons: 1, pointerId: 1, clientX: 1200 + (dx * step) / 10, clientY: 300 + (dy * step) / 10 });
    if (release) {
      fireEvent.pointerUp(icon, { button: 0, buttons: 0, pointerId: 1, clientX: 1200 + dx, clientY: 300 + dy });
      fireEvent.click(icon, { detail: 1 });
    }
  }

  test("lays the icons out down the right edge, Contact and Sectors at the next column's top and Trash at the foot", () => {
    render(<DesktopSurface onOpen={() => {}} />);
    expect(at("Jelly HD")).toEqual({ right: "0px", top: "0px" });
    expect(at("Lab")).toEqual({ right: "0px", top: "448px" });
    expect(at("Trash")).toEqual({ right: "0px", top: "560px" });
    expect(at("Contact")).toEqual({ right: "128px", top: "0px" });
  });

  test("a drag moves an icon to the cell it is let go on, saved with the settings; the press opens nothing", () => {
    const onOpen = vi.fn();
    render(<DesktopSurface onOpen={onOpen} />);
    act(() => drag("Lab", -256, -100));
    expect(at("Lab")).toEqual({ right: "256px", top: "336px" });
    expect(useSettings.getState().icons).toMatchObject({ lab: { col: 2, row: 3 }, hd: { col: 0, row: 0 } });
    expect(option("Lab")).toHaveAttribute("aria-selected", "true");
    expect(onOpen).not.toHaveBeenCalled();
    // A move shorter than a few pixels is a click.
    act(() => drag("Readme", 2, 1));
    expect(at("Readme")).toEqual({ right: "0px", top: "224px" });
    expect(option("Readme")).toHaveAttribute("aria-selected", "true");
  });

  test("let go over a window, the icon stays in its cell: the desktop takes a drop only where it shows", () => {
    render(<DesktopSurface onOpen={() => {}} />);
    const frame = document.createElement("div");
    frame.className = "window";
    const inside = frame.appendChild(document.createElement("span"));
    Object.defineProperty(document, "elementFromPoint", { value: () => inside, configurable: true });
    act(() => drag("Lab", -256, -100));
    expect(at("Lab")).toEqual({ right: "0px", top: "448px" });
    expect(useSettings.getState().icons).toBeNull();
    Reflect.deleteProperty(document, "elementFromPoint");
  });

  test("a drop on a taken cell goes to the nearest free one", () => {
    render(<DesktopSurface onOpen={() => {}} />);
    // Lab (row 4) let go on Jelly HD (row 0): Contact and Sectors hold the cells beside it, so the next free one across.
    act(() => drag("Lab", 0, -448));
    expect(at("Lab")).toEqual({ right: "256px", top: "0px" });
    expect(at("Jelly HD")).toEqual({ right: "0px", top: "0px" });
  });

  test("while it is dragged, a copy follows the pointer over the windows, hidden from screen readers", () => {
    const { container } = render(
      <DesktopSurface onOpen={() => {}}>
        <div className="window-layer" />
      </DesktopSurface>,
    );
    act(() => drag("Trash", -60, -40, { release: false }));
    const ghost = container.querySelector(".desk-icon-ghost")!;
    expect(ghost).toHaveAttribute("aria-hidden", "true");
    expect(ghost).toHaveTextContent("Trash");
    expect((ghost as HTMLElement).style.transform).toBe("translate(-60px, -40px)");
    // Drawn after the windows' layer, so over it.
    expect(container.querySelector(".window-layer")!.compareDocumentPosition(ghost) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(at("Trash")).toEqual({ right: "0px", top: "560px" });
    act(() => void fireEvent.pointerCancel(option("Trash"), { pointerId: 1 }));
    expect(container.querySelector(".desk-icon-ghost")).toBeNull();
    expect(at("Trash")).toEqual({ right: "0px", top: "560px" });
  });

  test("Shift and the arrows move the focused icon a cell, over taken ones; the arrows follow the icons as they stand", async () => {
    render(<DesktopSurface onOpen={() => {}} />);
    act(() => option("Lab").focus());
    await userEvent.keyboard("{Shift>}{ArrowLeft}{ArrowLeft}{/Shift}");
    expect(at("Lab")).toEqual({ right: "256px", top: "448px" });
    await userEvent.keyboard("{Shift>}{ArrowRight}{ArrowDown}{/Shift}");
    expect(at("Lab")).toEqual({ right: "128px", top: "560px" });
    expect(option("Lab")).toHaveFocus();
    // Column by column from the right: Trash is now the right column's last, then Contact and Lab in the next.
    act(() => option("Trash").focus());
    await userEvent.keyboard("{ArrowDown}");
    expect(option("Contact")).toHaveFocus();
    await userEvent.keyboard("{End}");
    expect(option("Lab")).toHaveFocus();
  });

  test("a saved layout is drawn where the desktop holds it, and gives way to the default on one too small for a cell", () => {
    act(() => useSettings.getState().set("icons", { hd: { col: 9, row: 5 }, projects: { col: 0, row: 0 }, readme: { col: 0, row: 1 }, terminal: { col: 0, row: 2 }, lab: { col: 0, row: 3 }, contact: { col: 0, row: 4 }, trash: { col: 0, row: 5 } }));
    const { unmount } = render(<DesktopSurface onOpen={() => {}} />);
    expect(at("Jelly HD")).toEqual({ right: "1152px", top: "560px" });
    unmount();
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(1024);
    render(<DesktopSurface onOpen={() => {}} />);
    expect(at("Jelly HD")).toEqual({ right: "0px", top: "0px" });
    // The saved one is kept for a wider window.
    expect(useSettings.getState().icons).toMatchObject({ hd: { col: 9, row: 5 } });
  });

  test("a press or the focus on the icons brings the desktop in front of the windows", () => {
    render(<DesktopSurface onOpen={() => {}} />);
    act(() => void useWindows.getState().open({ app: "x", title: "Front", size: { w: 300, h: 200 } }));
    expect(useWindows.getState().onDesk).toBe(false);
    act(() => void fireEvent.pointerDown(option("Readme"), { button: 0, pointerId: 1 }));
    expect(useWindows.getState().onDesk).toBe(true);
    act(() => useWindows.getState().focus("x"));
    expect(useWindows.getState().onDesk).toBe(false);
    act(() => option("Lab").focus());
    expect(useWindows.getState().onDesk).toBe(true);
  });
});
