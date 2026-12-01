import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { DEFAULT_SETTINGS, useSettings } from "../../core/settings";
import { commonText } from "../../i18n/common";
import { controlsText } from "../controls/text";
import { desktopText } from "../desktop/text";
import { storyLocale } from "../story-locale";
import { viewerText } from "../viewer/text";
import { BUILD, creditName } from "../../core/build";
import { AboutSheet } from "./about-sheet";
import { ControlPanelSheet } from "./control-panel-sheet";
import { phoneText } from "./text";
import { PhoneViewer } from "./viewer-dialog";

// A page with its button, as the dialogs open from it: the dialog is native and full screen, so the story is the screen. A page that
// scrolls, so the dither has something to dim.
function Page({ dialog }: { dialog: (close: () => void) => React.ReactNode }) {
  useState(() => useSettings.setState(DEFAULT_SETTINGS));
  const [open, setOpen] = useState(false);
  return (
    <main className="p-4">
      <h1>Jellycat Studio</h1>
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open}>
        Open
      </button>
      {open && dialog(() => setOpen(false))}
    </main>
  );
}

const meta = {
  title: "Phone/Dialogs",
  component: Page,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof Page>;
export default meta;
type Story = StoryObj<typeof meta>;

// What Esc and Android's back gesture do to the browser's modal dialog: the same request to close, `cancel` then `close`. (The stories'
// keyboard is synthetic and never reaches the browser's own Esc; the e2e test presses the real key.)
const requestClose = (dialog: HTMLElement) => (dialog as HTMLDialogElement).requestClose();

// A closed dialog is out of the accessibility tree at once; the host takes it out of the page a moment later.
const gone = (root: HTMLElement) => waitFor(() => expect(root.querySelector("dialog")).toBeNull());

/** The viewer from a picture: the name and the count in the double border, the picture whole in its colours, Close focused. */
export const Viewer: Story = {
  args: { dialog: (close) => <PhoneViewer slug="hundo" start={0} onClose={close} /> },
  play: async ({ canvasElement, globals }) => {
    const t = phoneText[storyLocale(globals)];
    const count = viewerText[storyLocale(globals)].count;
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Open" }));
    const viewer = await canvas.findByRole("dialog", { name: commonText[storyLocale(globals)].screenshotsTitle("Hundo") });
    // Modal, in the top layer: the browser inerts the page behind it.
    expect(viewer.matches(":modal")).toBe(true);
    await waitFor(() => expect(within(viewer).getByRole("button", { name: commonText[storyLocale(globals)].close })).toHaveFocus());
    await expect(within(viewer).getByText(count(1, 3))).toBeInTheDocument();
    await expect(within(viewer).getByRole("button", { name: t.previousPicture })).toHaveAttribute("aria-disabled", "true");

    await userEvent.click(within(viewer).getByRole("button", { name: t.nextPicture }));
    await expect(within(viewer).getByText(count(2, 3))).toBeInTheDocument();
    await userEvent.keyboard("{ArrowRight}");
    await expect(within(viewer).getByText(count(3, 3))).toBeInTheDocument();
    await expect(within(viewer).getByRole("button", { name: t.nextPicture })).toHaveAttribute("aria-disabled", "true");
  },
};

/** The last picture, a phone's own screenshot: the pane keeps the viewer's size and the picture is whole. */
export const ViewerPhonePicture: Story = {
  args: { dialog: (close) => <PhoneViewer slug="hundo" start={2} onClose={close} /> },
  play: async ({ canvasElement, globals }) => {
    const t = phoneText[storyLocale(globals)];
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Open" }));
    const viewer = await within(canvasElement).findByRole("dialog", { name: commonText[storyLocale(globals)].screenshotsTitle("Hundo") });
    await expect(within(viewer).getByText(viewerText[storyLocale(globals)].count(3, 3))).toBeInTheDocument();
    await expect(within(viewer).getByRole("button", { name: t.nextPicture })).toHaveAttribute("aria-disabled", "true");
  },
};

/** A request to close, as Esc and Android's back gesture make it, closes it and give the focus back to the button that opened it. */
export const ViewerCancel: Story = {
  args: { dialog: (close) => <PhoneViewer slug="hundo" start={1} onClose={close} /> },
  play: async ({ canvasElement, globals }) => {
    const canvas = within(canvasElement);
    const opener = canvas.getByRole("button", { name: "Open" });
    // Whatever an earlier story left open holds the lock: this one gives back what it took.
    const before = document.documentElement.style.overflow;
    await userEvent.click(opener);
    const viewer = await canvas.findByRole("dialog", { name: commonText[storyLocale(globals)].screenshotsTitle("Hundo") });
    expect(document.documentElement.style.overflow).toBe("hidden");
    requestClose(viewer);
    await gone(canvasElement);
    await expect(opener).toHaveFocus();
    expect(document.documentElement.style.overflow).toBe(before);
  },
};

/** The Control Panel's sheet: a window docked at the bottom over the dithered page, the checked phosphor focused. */
export const Sheet: Story = {
  args: { dialog: (close) => <ControlPanelSheet onClose={close} /> },
  play: async ({ canvasElement, globals }) => {
    // The settings' words are the controls' (app/os/controls/text.ts), in the story's language.
    const c = controlsText[storyLocale(globals)];
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Open" }));
    const sheet = await canvas.findByRole("dialog", { name: commonText[storyLocale(globals)].controlPanel });
    expect(sheet.matches(":modal")).toBe(true);
    await waitFor(() => expect(within(sheet).getByRole("radio", { name: c.green })).toHaveFocus());
    // The group's tab stop, so the first arrow moves: the focus came once the group knew its radios.
    await expect(within(sheet).getByRole("radio", { name: c.green })).toHaveAttribute("tabindex", "0");
    await userEvent.keyboard("{ArrowRight}");
    await expect(within(sheet).getByRole("radio", { name: c.amber })).toBeChecked();
    await userEvent.keyboard("{ArrowLeft}");
    await expect(within(sheet).getByRole("radio", { name: c.green })).toBeChecked();
    await userEvent.click(within(sheet).getByRole("radio", { name: c.amber }));
    await expect(within(sheet).getByRole("radio", { name: c.amber })).toBeChecked();
    await userEvent.click(within(sheet).getByRole("checkbox", { name: c.flicker }));
    await expect(within(sheet).getByRole("checkbox", { name: c.flicker })).toBeChecked();
    await expect(within(sheet).queryByText(desktopText[storyLocale(globals)].ditherPattern)).not.toBeInTheDocument();
    // The Sound row under Effects, on by default (no audio context until a click: the unit and e2e tests cover that).
    await expect(within(within(sheet).getByRole("group", { name: c.sound })).getByRole("checkbox", { name: c.on })).toBeChecked();
    // Put the store back: Storybook's UI doesn't reset it between stories.
    await userEvent.click(within(sheet).getByRole("radio", { name: c.green }));
    await userEvent.click(within(sheet).getByRole("checkbox", { name: c.flicker }));
  },
};

/** The close box and a tap on the dithered page close it, and the focus goes back to the button. */
export const SheetClose: Story = {
  args: { dialog: (close) => <ControlPanelSheet onClose={close} /> },
  play: async ({ canvasElement, globals }) => {
    const panel = commonText[storyLocale(globals)].controlPanel;
    const canvas = within(canvasElement);
    const opener = canvas.getByRole("button", { name: "Open" });
    await userEvent.click(opener);
    await userEvent.click(await within(await canvas.findByRole("dialog", { name: panel })).findByRole("button", { name: commonText[storyLocale(globals)].close }));
    await gone(canvasElement);
    await expect(opener).toHaveFocus();

    await userEvent.click(opener);
    const sheet = await canvas.findByRole("dialog", { name: panel });
    await userEvent.click(sheet);
    await gone(canvasElement);
    await expect(opener).toHaveFocus();
  },
};

/** The About sheet, from the footer's `Jelly-OS 1.0`: the studio, the build's commit and date, the credits; the close box focused. */
export const About: Story = {
  args: { dialog: (close) => <AboutSheet onClose={close} /> },
  play: async ({ canvasElement, globals }) => {
    const locale = storyLocale(globals);
    const canvas = within(canvasElement);
    const opener = canvas.getByRole("button", { name: "Open" });
    await userEvent.click(opener);
    const sheet = await canvas.findByRole("dialog", { name: "Jelly-OS 1.0" });
    expect(sheet.matches(":modal")).toBe(true);
    await expect(within(sheet).getByRole("heading", { name: "Jelly-OS 1.0" })).toBeVisible();
    await expect(within(sheet).getByText("Jellycat Studio")).toBeVisible();
    await expect(within(sheet).getByText(phoneText[locale].commit)).toBeVisible();
    await expect(within(sheet).getByText(BUILD.commit)).toBeVisible();
    await expect(within(sheet).getByText(commonText[locale].builtWith)).toBeVisible();
    await expect(BUILD.credits.length).toBeGreaterThan(0);
    for (const credit of BUILD.credits) await expect(within(sheet).getByText(creditName(credit))).toBeVisible();
    await waitFor(() => expect(within(sheet).getByRole("button", { name: commonText[locale].close })).toHaveFocus());
    await userEvent.click(within(sheet).getByRole("button", { name: commonText[locale].close }));
    await gone(canvasElement);
    await expect(opener).toHaveFocus();
  },
};
