import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { LocaleContext } from "../../i18n/locale";
import { DesktopContext } from "../desktop/apps/context";
import { openBitmap, openInfo, openStudioReadme } from "../desktop/apps/launch";
import { SystemMenus } from "../desktop/menubar/menus";
import { MenuBar } from "../desktop/surface/menu-bar";
import { useWindows } from "../desktop/windows/store";
import { useBitmap, type BitmapCommands } from "./commands";

// The menu bar while Bitmap is in front (docs/design.md Desktop, the menu map): File's New and Save as PNG..., Edit's Undo (dim with
// nothing to undo) and Copy (never dim once the drawing is there), each acting on the drawing and handing the keys back to it.

function Bar({ locale = "en" }: { locale?: "en" | "fr" }) {
  return (
    <LocaleContext value={locale}>
      <DesktopContext.Provider value={{ openProject: openInfo }}>
        <MenuBar>
          <SystemMenus />
        </MenuBar>
      </DesktopContext.Provider>
    </LocaleContext>
  );
}

const titles = () => within(screen.getByRole("menubar")).getAllByRole("menuitem").map((each) => each.textContent || each.getAttribute("aria-label"));
const lines = async () => [...(await screen.findByRole("menu")).querySelectorAll('[role^="menuitem"]')].map((each) => [each.textContent, each.getAttribute("aria-disabled") === "true" || each.hasAttribute("data-disabled")]);

function commands(): BitmapCommands {
  const made = { clear: vi.fn(), save: vi.fn(), copy: vi.fn(), undo: vi.fn(), focus: vi.fn() };
  act(() => useBitmap.setState({ commands: made, canUndo: false }));
  return made;
}

describe("Bitmap's menus", () => {
  it("show File and Edit while Bitmap is in front, and leave a text window's Edit as it was", () => {
    render(<Bar />);
    act(() => openBitmap());
    expect(titles()).toEqual(["Jelly-OS", "File", "Edit", "Special", "Window", "EN"]);
    act(() => openStudioReadme());
    expect(titles()).toEqual(["Jelly-OS", "File", "Edit", "Special", "Window", "EN"]);
  });

  it("File: New and Save as PNG... act on the drawing and hand the keys back; Close Window closes it", async () => {
    const user = userEvent.setup();
    render(<Bar />);
    act(() => openBitmap());
    const made = commands();
    await user.click(screen.getByRole("menuitem", { name: "File" }));
    expect(await lines()).toEqual([
      ["New", false],
      ["Save as PNG...", false],
      ["Close Window", false],
    ]);
    await user.click(screen.getByRole("menuitem", { name: "New" }));
    expect(made.clear).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(made.focus).toHaveBeenCalledTimes(1));
    await user.click(screen.getByRole("menuitem", { name: "File" }));
    await user.click(await screen.findByRole("menuitem", { name: "Save as PNG..." }));
    expect(made.save).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("menuitem", { name: "File" }));
    await user.click(await screen.findByRole("menuitem", { name: "Close Window" }));
    expect(useWindows.getState().windows.bitmap).toBeUndefined();
  });

  it("Edit: Undo dim with nothing to undo; Copy never dim; each acting on the drawing", async () => {
    const user = userEvent.setup();
    render(<Bar />);
    act(() => openBitmap());
    const made = commands();
    await user.click(screen.getByRole("menuitem", { name: "Edit" }));
    expect(await lines()).toEqual([
      ["Undo", true],
      ["Copy", false],
    ]);
    await user.click(screen.getByRole("menuitem", { name: "Copy" }));
    expect(made.copy).toHaveBeenCalledTimes(1);
    act(() => useBitmap.setState({ canUndo: true }));
    await user.click(screen.getByRole("menuitem", { name: "Edit" }));
    expect(await lines()).toEqual([
      ["Undo", false],
      ["Copy", false],
    ]);
    await user.click(screen.getByRole("menuitem", { name: "Undo" }));
    expect(made.undo).toHaveBeenCalledTimes(1);
  });

  it("are dim while the window's code is still on its way", async () => {
    const user = userEvent.setup();
    render(<Bar />);
    act(() => openBitmap());
    await user.click(screen.getByRole("menuitem", { name: "Edit" }));
    expect(await lines()).toEqual([
      ["Undo", true],
      ["Copy", true],
    ]);
  });

  it("speak French on a French page", async () => {
    const user = userEvent.setup();
    render(<Bar locale="fr" />);
    act(() => openBitmap());
    commands();
    await user.click(screen.getByRole("menuitem", { name: "Fichier" }));
    expect((await lines()).map(([label]) => label)).toEqual(["Nouveau", "Enregistrer en PNG...", "Fermer la fenêtre"]);
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("menuitem", { name: "Édition" }));
    expect((await lines()).map(([label]) => label)).toEqual(["Annuler", "Copier"]);
  });
});
