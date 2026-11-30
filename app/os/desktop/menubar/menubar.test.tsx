import { LocaleContext, useLocaleChoice } from "../../../i18n/locale";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { useSettings } from "../../../core/settings";
import { useFolderViews } from "../apps/folder-view";
import { DesktopContext } from "../apps/context";
import { openControlPanel, openFolder, openInfo } from "../apps/launch";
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

describe("the menu bar", () => {
  it("has the cat menu and the five menus, in the mockup's order, and the language's at the right", () => {
    render(<Bar />);
    const triggers = screen.getAllByRole("menuitem").map((each) => each.textContent || each.getAttribute("aria-label"));
    expect(triggers).toEqual(["Jelly-OS", "File", "Edit", "View", "Special", "Window", "EN"]);
    expect(item("Language: EN")).toHaveClass("menubar-trigger-end");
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
    expect(screen.getAllByRole("menuitem").slice(7).map((each) => each.textContent)).toEqual(["About Jelly-OS", "Legal notice", "Control Panel"]);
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
    const triggers = screen.getAllByRole("menuitem").map((each) => each.textContent || each.getAttribute("aria-label"));
    expect(triggers).toEqual(["Jelly-OS", "Fichier", "Édition", "Affichage", "Spécial", "Fenêtre", "FR"]);
    await user.click(item("Jelly-OS"));
    await screen.findByRole("menuitem", { name: "À propos de Jelly-OS" });
    expect(screen.getAllByRole("menuitem").slice(7).map((each) => each.textContent)).toEqual(["À propos de Jelly-OS", "Mentions légales", "Panneau de configuration"]);
    await user.keyboard("{Escape}");
    await user.click(item("Fenêtre"));
    const names = (await screen.findAllByRole("menuitemradio")).map((each) => each.textContent);
    expect(names).toEqual(["Projets", "Infos de Hundo"]);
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
    await user.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}");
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

  it("File: Open, Get Info and Close Window are dim with nothing to act on, and act on the selection and the front window", async () => {
    const user = userEvent.setup();
    render(<Bar />);
    await user.click(screen.getByRole("menuitem", { name: "File" }));
    for (const name of ["Open", "Get Info", "Close Window"])
      expect(await screen.findByRole("menuitem", { name })).toHaveAttribute("aria-disabled", "true");
    await user.keyboard("{Escape}");

    useWindows.getState().open({ app: "x", title: "Front", size: { w: 300, h: 200 } });
    useSelection.getState().report("desktop", "projects");
    await user.click(screen.getByRole("menuitem", { name: "File" }));
    expect(await screen.findByRole("menuitem", { name: "Open" })).not.toHaveAttribute("aria-disabled", "true");
    expect(item("Get Info")).toHaveAttribute("aria-disabled", "true");
    await user.click(item("Open"));
    expect(useWindows.getState().windows["folder:projects"]).toBeDefined();

    await user.click(screen.getByRole("menuitem", { name: "File" }));
    await user.click(await screen.findByRole("menuitem", { name: "Close Window" }));
    expect(useWindows.getState().windows["folder:projects"]).toBeUndefined();
  });

  it("Get Info is live for a project selected in a folder window", async () => {
    const user = userEvent.setup();
    openFolder("web");
    useSelection.getState().report("folder:web", "hundo");
    render(<Bar />);
    await user.click(screen.getByRole("menuitem", { name: "File" }));
    await user.click(await screen.findByRole("menuitem", { name: "Get Info" }));
    expect(useWindows.getState().windows["info:hundo"]).toBeDefined();
  });

  it("Edit is dim", async () => {
    const user = userEvent.setup();
    render(<Bar />);
    await user.click(screen.getByRole("menuitem", { name: "Edit" }));
    for (const name of ["Undo", "Cut", "Copy", "Paste"])
      expect(await screen.findByRole("menuitem", { name })).toHaveAttribute("aria-disabled", "true");
  });

  it("View: dim unless a folder window is in front; it sets that window's view and shows the current one checked", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Bar />);
    await user.click(screen.getByRole("menuitem", { name: "View" }));
    expect(await screen.findByRole("menuitemradio", { name: "by Icon" })).toHaveAttribute("aria-disabled", "true");
    await user.keyboard("{Escape}");

    openFolder("projects");
    rerender(<Bar />);
    await user.click(screen.getByRole("menuitem", { name: "View" }));
    expect(await screen.findByRole("menuitemradio", { name: "by Icon" })).toBeChecked();
    await user.click(screen.getByRole("menuitemradio", { name: "by Name" }));
    expect(useFolderViews.getState().views["folder:projects"]).toBe("name");
    await user.click(screen.getByRole("menuitem", { name: "View" }));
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

  it("Window lists the open windows with the front one checked, and picking one brings it forward", async () => {
    const user = userEvent.setup();
    render(<Bar />);
    await user.click(screen.getByRole("menuitem", { name: "Window" }));
    expect(await screen.findByRole("menuitem", { name: "No windows" })).toHaveAttribute("aria-disabled", "true");
    await user.keyboard("{Escape}");

    openFolder("projects");
    openControlPanel();
    await user.click(screen.getByRole("menuitem", { name: "Window" }));
    expect(await screen.findByRole("menuitemradio", { name: "Control Panel" })).toBeChecked();
    expect(screen.getByRole("menuitemradio", { name: "Projects" })).not.toBeChecked();
    await user.click(screen.getByRole("menuitemradio", { name: "Projects" }));
    expect(useWindows.getState().order.at(-1)).toBe("folder:projects");
  });
});
