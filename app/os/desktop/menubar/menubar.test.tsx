import { LocaleContext, useLocaleChoice } from "../../../i18n/locale";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { useSettings } from "../../../core/settings";
import { useFolderViews } from "../apps/folder-view";
import { DesktopContext } from "../apps/context";
import { openControlPanel, openFolder, openInfo, openStudioReadme } from "../apps/launch";
import { MenuBar } from "../surface/menu-bar";
import { useWindows } from "../windows/store";
import { SystemMenus } from "./menus";
import { useSelection } from "./selection";

function Bar(props: { onRestart?: () => void; onShutDown?: () => void }) {
  return (
    <DesktopContext.Provider value={{ openProject: openInfo }}>
      <MenuBar>
        <SystemMenus {...props} />
      </MenuBar>
    </DesktopContext.Provider>
  );
}

const item = (name: string) => screen.getByRole("menuitem", { name });
/** The bar's titles, as a reader meets them. */
const titles = () => within(screen.getByRole("menubar")).getAllByRole("menuitem").map((each) => each.textContent || each.getAttribute("aria-label"));
/** The open drop-down's lines. */
const lines = async () => [...(await screen.findByRole("menu")).querySelectorAll('[role^="menuitem"]')].map((each) => each.textContent);


describe("the menu bar", () => {
  it("follows what is in front: the bare desktop, a folder, a text window, any other window; the cat and the language always", () => {
    const { rerender } = render(<Bar />);
    expect(titles()).toEqual(["Jelly-OS", "File", "View", "Special", "EN"]);
    expect(item("Language: EN")).toHaveClass("menubar-trigger-end");
    act(() => openFolder("projects"));
    rerender(<Bar />);
    expect(titles()).toEqual(["Jelly-OS", "File", "View", "Special", "Window", "EN"]);
    act(() => openStudioReadme());
    expect(titles()).toEqual(["Jelly-OS", "File", "Edit", "Special", "Window", "EN"]);
    act(() => openControlPanel());
    expect(titles()).toEqual(["Jelly-OS", "File", "Special", "Window", "EN"]);
    // An empty folder has nothing to view.
    act(() => openFolder("trash"));
    expect(titles()).toEqual(["Jelly-OS", "File", "Special", "Window", "EN"]);
    // The desktop clicked comes in front, with its own menus, the windows still open.
    act(() => useWindows.getState().toDesk());
    expect(titles()).toEqual(["Jelly-OS", "File", "View", "Special", "Window", "EN"]);
    act(() => useWindows.getState().focus("readme"));
    expect(titles()).toEqual(["Jelly-OS", "File", "Edit", "Special", "Window", "EN"]);
  });

  it("the language menu names each language in its own words and switches to the one picked", async () => {
    const user = userEvent.setup();
    render(<Bar />);
    await user.click(item("Language: EN"));
    const english = await screen.findByRole("menuitemradio", { name: "English" });
    expect(english).toHaveAttribute("aria-checked", "true");
    const french = screen.getByRole("menuitemradio", { name: "Français" });
    expect(french).toHaveAttribute("lang", "fr");
    await user.click(french);
    expect(useLocaleChoice.getState().chosen).toBe("fr");
  });

  it("the cat menu holds About and Control Panel; Control Panel opens its window", async () => {
    const user = userEvent.setup();
    render(<Bar />);
    await user.click(screen.getByRole("menuitem", { name: "Jelly-OS" }));
    expect(await screen.findByRole("menuitem", { name: "About Jelly-OS" })).toBeInTheDocument();
    await user.click(item("Control Panel"));
    expect(useWindows.getState().windows.panel).toBeDefined();
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  });

  it("the cat menu holds the legal notice under About, between it and Control Panel; it opens its window", async () => {
    const user = userEvent.setup();
    render(<Bar />);
    await user.click(screen.getByRole("menuitem", { name: "Jelly-OS" }));
    await screen.findByRole("menuitem", { name: "About Jelly-OS" });
    expect(await lines()).toEqual(["About Jelly-OS", "Legal notice", "Control Panel"]);
    expect(item("Legal notice")).not.toHaveAttribute("lang");
    await user.click(item("Legal notice"));
    expect(useWindows.getState().windows.legal).toMatchObject({ app: "legal" });
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    // The Window menu names it as its window does.
    await user.click(screen.getByRole("menuitem", { name: "Window" }));
    expect(await screen.findByRole("menuitemradio", { name: "Legal notice" })).not.toHaveAttribute("lang");
  });

  it("speaks French on a French page: the menus, their items and the windows' names", async () => {
    const user = userEvent.setup();
    openFolder("projects");
    openInfo("hundo");
    render(
      <LocaleContext value="fr">
        <Bar />
      </LocaleContext>,
    );
    expect(titles()).toEqual(["Jelly-OS", "Fichier", "Spécial", "Fenêtre", "FR"]);
    await user.click(item("Jelly-OS"));
    await screen.findByRole("menuitem", { name: "À propos de Jelly-OS" });
    expect(await lines()).toEqual(["À propos de Jelly-OS", "Mentions légales", "Panneau de configuration"]);
    await user.keyboard("{Escape}");
    await user.click(item("Fichier"));
    expect(await lines()).toEqual(["Fermer la fenêtre"]);
    await user.keyboard("{Escape}");
    act(() => openStudioReadme());
    await user.click(item("Édition"));
    expect(await lines()).toEqual(["Copier", "Tout sélectionner"]);
    await user.keyboard("{Escape}");
    act(() => useWindows.getState().toDesk());
    await user.click(item("Affichage"));
    expect(await lines()).toEqual(["Ranger"]);
    await user.keyboard("{Escape}");
    act(() => useWindows.getState().focus("folder:projects"));
    await user.click(item("Affichage"));
    expect(await lines()).toEqual(["par icône", "par nom"]);
    await user.keyboard("{Escape}");
    await user.click(item("Fenêtre"));
    const names = (await screen.findAllByRole("menuitemradio")).map((each) => each.textContent);
    expect(names).toEqual(["Projets", "Infos de Hundo", "Lisez-moi"]);
  });

  it("About names the OS and the studio; OK closes it", async () => {
    const user = userEvent.setup();
    render(<Bar />);
    await user.click(screen.getByRole("menuitem", { name: "Jelly-OS" }));
    await user.click(await screen.findByRole("menuitem", { name: "About Jelly-OS" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Jelly-OS 1.0" }, { timeout: 3000 });
    expect(dialog).toHaveTextContent("Jellycat Studio");
    // The dialog puts the focus on its default button after it opens: Enter before that presses nothing.
    await waitFor(() => expect(screen.getByRole("button", { name: "OK" })).toHaveFocus());
    await user.keyboard("{Enter}");
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });

  it("the keyboard: arrows across, down into a menu, Enter selects, Esc closes", async () => {
    const user = userEvent.setup();
    render(<Bar />);
    act(() => screen.getByRole("menuitem", { name: "File" }).focus());
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(screen.getByRole("menuitem", { name: "Special" })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    const green = await screen.findByRole("menuitemradio", { name: "Green phosphor" });
    // The menu puts the focus on its first item after it opens: an arrow before that starts the walk from the top, a step short.
    await waitFor(() => expect(green).toHaveFocus());
    await user.keyboard("{ArrowDown}");
    await waitFor(() => expect(screen.getByRole("menuitemradio", { name: "Amber phosphor" })).toHaveFocus());
    await user.keyboard("{Enter}");
    expect(useSettings.getState().phosphor).toBe("amber");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());

    await user.keyboard("{ArrowDown}");
    expect(await screen.findByRole("menu")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  });

  it("File on the desktop: Open alone, dim with no icon selected, opening the selected icon", async () => {
    const user = userEvent.setup();
    render(<Bar />);
    await user.click(item("File"));
    expect(await lines()).toEqual(["Open"]);
    expect(item("Open")).toHaveAttribute("aria-disabled", "true");
    await user.keyboard("{Escape}");

    act(() => useSelection.getState().report("desktop", "projects"));
    await user.click(item("File"));
    await user.click(await screen.findByRole("menuitem", { name: "Open" }));
    expect(useWindows.getState().windows["folder:projects"]).toBeDefined();
  });

  it("File in a folder: Open on its selected item, Get Info where it holds projects, Close Window", async () => {
    const user = userEvent.setup();
    act(() => openFolder("projects"));
    render(<Bar />);
    await user.click(item("File"));
    expect(await lines()).toEqual(["Open", "Close Window"]);
    expect(item("Open")).toHaveAttribute("aria-disabled", "true");
    await user.keyboard("{Escape}");

    // A desktop icon selected is not this folder's: Open stays dim in the folder.
    act(() => useSelection.getState().report("desktop", "lab"));
    await user.click(item("File"));
    expect(await screen.findByRole("menuitem", { name: "Open" })).toHaveAttribute("aria-disabled", "true");
    await user.keyboard("{Escape}");

    act(() => useSelection.getState().report("folder:projects", "web"));
    await user.click(item("File"));
    await user.click(await screen.findByRole("menuitem", { name: "Open" }));
    expect(useWindows.getState().windows["folder:web"]).toBeDefined();

    await user.click(item("File"));
    expect(await lines()).toEqual(["Open", "Get Info", "Close Window"]);
    expect(item("Get Info")).toHaveAttribute("aria-disabled", "true");
    await user.keyboard("{Escape}");
    act(() => useSelection.getState().report("folder:web", "hundo"));
    await user.click(item("File"));
    await user.click(await screen.findByRole("menuitem", { name: "Get Info" }));
    expect(useWindows.getState().windows["info:hundo"]).toBeDefined();

    // The Info window in front: Close Window alone, and it closes that one.
    await user.click(item("File"));
    expect(await lines()).toEqual(["Close Window"]);
    await user.click(item("Close Window"));
    expect(useWindows.getState().windows["info:hundo"]).toBeUndefined();
  });

  it("Edit: Copy dim with nothing selected, Select All selecting the window's text and putting the focus there", async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, "clipboard", { value: { writeText: vi.fn() }, configurable: true });
    // The window's frame as the layer draws it: the store names it, the page holds its text.
    act(() => void useWindows.getState().open({ id: "readme", app: "readme", size: { w: 600, h: 400 } }));
    render(
      <>
        <Bar />
        <div data-window="readme">
          <div className="app-doc" tabIndex={0}>
            I design and build web and mobile apps.
          </div>
        </div>
      </>,
    );
    await user.click(item("Edit"));
    expect(await screen.findByRole("menuitem", { name: "Copy" })).toHaveAttribute("aria-disabled", "true");
    await user.click(item("Select All"));
    const text = document.querySelector(".app-doc")!;
    await waitFor(() => expect(document.getSelection()?.toString()).toBe("I design and build web and mobile apps."));
    expect(text).toHaveFocus();

    // Copy on what Select All selected: jsdom moves the page's selection to whatever takes the focus, as Chrome doesn't, so edit.test.ts
    // reads it directly and e2e/menubar.spec.ts copies it through the menu in Chrome.
    Reflect.deleteProperty(navigator, "clipboard");
  });

  it("Edit in a window's fields: Copy reads the field's own selection, Select All selects the field the focus was last in", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    act(() => void useWindows.getState().open({ id: "contact", app: "contact", size: { w: 600, h: 400 } }));
    render(
      <>
        <Bar />
        <div data-window="contact">
          <input aria-label="Name" defaultValue="Max" />
          <textarea aria-label="Message" defaultValue="Hello there" />
        </div>
      </>,
    );
    const message = screen.getByLabelText<HTMLTextAreaElement>("Message");
    act(() => message.focus());
    message.setSelectionRange(0, 5);
    await user.click(item("Edit"));
    await user.click(await screen.findByRole("menuitem", { name: "Copy" }));
    expect(writeText).toHaveBeenCalledExactlyOnceWith("Hello");
    await user.click(item("Edit"));
    await user.click(await screen.findByRole("menuitem", { name: "Select All" }));
    await waitFor(() => expect(message).toHaveFocus());
    expect([message.selectionStart, message.selectionEnd]).toEqual([0, 11]);
    Reflect.deleteProperty(navigator, "clipboard");
  });

  it("View on the desktop: Clean Up puts the icons back on their default layout, dim while no layout is saved", async () => {
    const user = userEvent.setup();
    render(<Bar />);
    await user.click(item("View"));
    expect(await screen.findByRole("menuitem", { name: "Clean Up" })).toHaveAttribute("aria-disabled", "true");
    await user.keyboard("{Escape}");
    act(() => useSettings.getState().set("icons", { hd: { col: 3, row: 2 } }));
    await user.click(item("View"));
    await user.click(await screen.findByRole("menuitem", { name: "Clean Up" }));
    expect(useSettings.getState().icons).toBeNull();
  });

  it("View in a folder: sets that window's view and shows the current one checked", async () => {
    const user = userEvent.setup();
    act(() => openFolder("projects"));
    render(<Bar />);
    await user.click(item("View"));
    expect(await screen.findByRole("menuitemradio", { name: "by Icon" })).toBeChecked();
    await user.click(screen.getByRole("menuitemradio", { name: "by Name" }));
    expect(useFolderViews.getState().views["folder:projects"]).toBe("name");
    await user.click(item("View"));
    expect(await screen.findByRole("menuitemradio", { name: "by Name" })).toBeChecked();
  });

  it("Special: the phosphors, the effects as one switch, the dither", async () => {
    const user = userEvent.setup();
    render(<Bar />);
    await user.click(screen.getByRole("menuitem", { name: "Special" }));
    expect(await screen.findByRole("menuitemradio", { name: "Green phosphor" })).toBeChecked();
    await user.click(screen.getByRole("menuitemradio", { name: "White phosphor" }));
    expect(useSettings.getState().phosphor).toBe("white");

    await user.click(screen.getByRole("menuitem", { name: "Special" }));
    expect(await screen.findByRole("menuitemcheckbox", { name: "CRT effects" })).toBeChecked();
    await user.click(screen.getByRole("menuitemcheckbox", { name: "CRT effects" }));
    expect(useSettings.getState()).toMatchObject({ scanlines: false, glow: false, flicker: false });
    await user.click(screen.getByRole("menuitem", { name: "Special" }));
    await user.click(await screen.findByRole("menuitemcheckbox", { name: "CRT effects" }));
    expect(useSettings.getState()).toMatchObject({ scanlines: true, glow: true, flicker: false });

    await user.click(screen.getByRole("menuitem", { name: "Special" }));
    await user.click(await screen.findByRole("menuitemcheckbox", { name: "Dither pattern" }));
    expect(useSettings.getState().dither).toBe(false);
  });

  it("Restart closes every window and tells the host", async () => {
    const user = userEvent.setup();
    const onRestart = vi.fn();
    openFolder("projects");
    render(<Bar onRestart={onRestart} />);
    await user.click(screen.getByRole("menuitem", { name: "Special" }));
    await user.click(await screen.findByRole("menuitem", { name: "Restart" }));
    expect(onRestart).toHaveBeenCalledOnce();
    expect(useWindows.getState().windows).toEqual({});
    expect(useWindows.getState().opened).toBe(0);
  });

  it("Shut Down... asks first: Cancel keeps everything, Shut Down closes the windows and tells the host", async () => {
    const user = userEvent.setup();
    const onShutDown = vi.fn();
    openFolder("projects");
    render(<Bar onShutDown={onShutDown} />);
    await user.click(screen.getByRole("menuitem", { name: "Special" }));
    await user.click(await screen.findByRole("menuitem", { name: "Shut Down..." }));
    expect(await screen.findByRole("alertdialog", { name: "Shut down Jelly-OS?" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(onShutDown).not.toHaveBeenCalled();
    expect(useWindows.getState().windows["folder:projects"]).toBeDefined();

    await user.click(screen.getByRole("menuitem", { name: "Special" }));
    await user.click(await screen.findByRole("menuitem", { name: "Shut Down..." }));
    await screen.findByRole("alertdialog");
    await waitFor(() => expect(screen.getByRole("button", { name: "Shut Down" })).toHaveFocus());
    await user.keyboard("{Enter}");
    expect(onShutDown).toHaveBeenCalledOnce();
    expect(useWindows.getState().windows).toEqual({});
  });

  it("Window, while a window is open, lists them with the front one checked (none while the desktop is), and picking one brings it forward", async () => {
    const user = userEvent.setup();
    render(<Bar />);
    expect(screen.queryByRole("menuitem", { name: "Window" })).toBeNull();

    act(() => {
      openFolder("projects");
      openControlPanel();
    });
    await user.click(screen.getByRole("menuitem", { name: "Window" }));
    expect(await screen.findByRole("menuitemradio", { name: "Control Panel" })).toBeChecked();
    expect(screen.getByRole("menuitemradio", { name: "Projects" })).not.toBeChecked();
    await user.click(screen.getByRole("menuitemradio", { name: "Projects" }));
    expect(useWindows.getState().order.at(-1)).toBe("folder:projects");

    act(() => useWindows.getState().toDesk());
    await user.click(screen.getByRole("menuitem", { name: "Window" }));
    for (const radio of await screen.findAllByRole("menuitemradio")) expect(radio).not.toBeChecked();
    await user.click(screen.getByRole("menuitemradio", { name: "Control Panel" }));
    expect(useWindows.getState()).toMatchObject({ onDesk: false });
    expect(useWindows.getState().order.at(-1)).toBe("panel");
  });
});
