import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { useSettings } from "../../../core/settings";
import { Crt } from "../../crt";
import { storyLocale } from "../../story-locale";
import { Desktop } from "../desktop";
import { openControlPanel, openFolder } from "../apps/launch";
import { useFolderViews } from "../apps/folder-view";
import { desktopText } from "../text";
import { useWindows } from "../windows/store";
import { useSelection } from "./selection";

// The desktop at the mockup's frame (652x480) with Projects and the Control Panel open, and a menu opened by each story.
function Booted() {
  // Once, before the first paint, so the windows are there when the play function runs.
  useState(() => {
    useWindows.setState(useWindows.getInitialState(), true);
    useSettings.getState().reset();
    useFolderViews.setState({ views: {} });
    useSelection.setState({ selected: null });
    useWindows.getState().setDesk({ w: 652, h: 456 });
    openFolder("projects");
    openControlPanel();
  });
  return <Desktop onRestart={() => {}} onShutDown={() => {}} />;
}

const meta = {
  title: "OS/Menu bar",
  component: Booted,
  decorators: [
    (Story) => (
      <div className="h-120 w-163">
        <Crt>
          <Story />
        </Crt>
      </div>
    ),
  ],
} satisfies Meta<typeof Booted>;
export default meta;

type Story = StoryObj<typeof meta>;

/** The desktop's words in the story's language. */
const words = (globals: Record<string, unknown>) => desktopText[storyLocale(globals)];

const bar = (canvasElement: HTMLElement, name: string) => within(canvasElement).getByRole("menuitem", { name });
const openMenu = async (canvasElement: HTMLElement, name: string) => {
  await userEvent.click(bar(canvasElement, name));
  await expect(await within(canvasElement).findByRole("menu")).toBeVisible();
};

export const Closed: Story = {
  play: async ({ canvasElement, globals }) => {
    const t = words(globals);
    await expect(
      within(canvasElement)
        .getAllByRole("menuitem")
        .map((each) => each.textContent || each.getAttribute("aria-label")),
    ).toEqual(["Jelly-OS", t.file, t.edit, t.view, t.special, t.window, storyLocale(globals).toUpperCase()]);
  },
};

export const LanguageMenu: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("menuitem", { name: /: (EN|FR)$/ }));
    await expect(await within(canvasElement).findByRole("menu")).toBeVisible();
  },
};

export const CatMenu: Story = { play: ({ canvasElement }) => openMenu(canvasElement, "Jelly-OS") };
export const File: Story = { play: ({ canvasElement, globals }) => openMenu(canvasElement, words(globals).file) };
export const Edit: Story = { play: ({ canvasElement, globals }) => openMenu(canvasElement, words(globals).edit) };
export const View: Story = { play: ({ canvasElement, globals }) => openMenu(canvasElement, words(globals).view) };
export const Special: Story = { play: ({ canvasElement, globals }) => openMenu(canvasElement, words(globals).special) };
export const WindowMenu: Story = { play: ({ canvasElement, globals }) => openMenu(canvasElement, words(globals).window) };

/** Hover moves between menus while one is open. */
export const HoverSwitches: Story = {
  play: async ({ canvasElement, globals }) => {
    const t = words(globals);
    await openMenu(canvasElement, t.file);
    await userEvent.hover(bar(canvasElement, t.edit));
    await userEvent.hover(bar(canvasElement, t.special));
    await waitFor(() => expect(within(canvasElement).getByRole("menuitem", { name: t.restart })).toBeVisible());
    await expect(within(canvasElement).queryByRole("menuitem", { name: t.closeWindow })).toBeNull();
  },
};

export const KeyboardAndEscape: Story = {
  play: async ({ canvasElement, globals }) => {
    const t = words(globals);
    bar(canvasElement, t.file).focus();
    await userEvent.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}{ArrowDown}");
    await expect(await within(canvasElement).findByRole("menuitemradio", { name: t.greenPhosphor })).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(within(canvasElement).queryByRole("menu")).toBeNull());
  },
};

export const About: Story = {
  play: async ({ canvasElement, globals }) => {
    await openMenu(canvasElement, "Jelly-OS");
    await userEvent.click(within(canvasElement).getByRole("menuitem", { name: words(globals).about("Jelly-OS") }));
    await expect(await within(canvasElement).findByRole("alertdialog", { name: "Jelly-OS 1.0" })).toBeVisible();
  },
};

export const ShutDown: Story = {
  play: async ({ canvasElement, globals }) => {
    const t = words(globals);
    await openMenu(canvasElement, t.special);
    await userEvent.click(within(canvasElement).getByRole("menuitem", { name: t.shutDown }));
    await expect(await within(canvasElement).findByRole("alertdialog", { name: t.shutDownQuestion("Jelly-OS") })).toBeVisible();
  },
};
