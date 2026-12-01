import { expect, userEvent, within } from "storybook/test";
import { useState } from "react";

import { OS_NAME } from "../../../core/site";
import { commonText } from "../../../i18n/common";
import { useText } from "../../../i18n/text";
import { Crt } from "../../crt";
import { storyLocale } from "../../story-locale";
import { desktopText } from "../text";
import { AlertDialog } from "./alert-dialog";
import { useWindows } from "./store";
import { WindowLayer } from "./window-layer";

import type { Meta, StoryObj } from "@storybook/react-vite";
import type { AppProps } from "../registry";

const Text = ({ text }: AppProps & { text: string }) => <p>{text}</p>;
const registry = { text: Text };

// Opens windows the way the desktop will, at the mockup's frame (652×456 under the 24px menu bar).
// Each window is titled with one of the desktop's names, in the story's language.
function Desk({ windows }: { windows: { name: "projects" | "readme"; id: string; w: number; h: number; text: string }[] }) {
  const t = useText(commonText);
  // Once, before the first paint, so the windows are there when the play function runs.
  useState(() => {
    // Storybook's UI doesn't reset the store between stories as Vitest does.
    useWindows.setState(useWindows.getInitialState(), true);
    const { setDesk, open } = useWindows.getState();
    setDesk({ w: 652, h: 456 });
    for (const { id, name, w, h, text } of windows) open({ id, app: "text", title: t[name], size: { w, h }, props: { text } });
  });
  return (
    <div className="relative overflow-hidden dither" style={{ width: 652, height: 456 }}>
      <WindowLayer registry={registry} />
    </div>
  );
}

const meta = {
  title: "OS/Windows",
  component: Desk,
  decorators: [
    // The desktop's type, which windows and dialogs inherit from it (app/os/desktop/desktop.tsx).
    (Story) => (
      <Crt>
        <div className="size-full text-lg leading-[1.1]">
          <Story />
        </div>
      </Crt>
    ),
  ],
  args: {
    windows: [
      { id: "back", name: "projects", w: 380, h: 232, text: "Behind." },
      { id: "front", name: "readme", w: 340, h: 210, text: "In front: its title bar is inverse." },
    ],
  },
} satisfies Meta<typeof Desk>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Stacked: Story = {};

export const Collapsed: Story = {
  play: async ({ canvasElement, globals }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getAllByRole("button", { name: desktopText[storyLocale(globals)].collapse })[1]!);
    await expect(useWindows.getState().windows.front?.collapsed).toBe(true);
  },
};

export const Zoomed: Story = {
  play: async ({ canvasElement, globals }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getAllByRole("button", { name: desktopText[storyLocale(globals)].zoom })[1]!);
    await expect(useWindows.getState().windows.front).toMatchObject({ x: 8, y: 8 });
  },
};

export const MovedByKeyboard: Story = {
  play: async ({ canvasElement, globals }) => {
    const front = within(canvasElement).getByRole("dialog", { name: commonText[storyLocale(globals)].readme });
    within(front).getByRole("group").focus();
    await userEvent.keyboard("{ArrowRight}{ArrowDown}{Shift>}{ArrowRight}{/Shift}");
    await expect(useWindows.getState().windows.front).toMatchObject({ x: 50, y: 42, w: 348 });
  },
};

function AlertDemo({ container }: { container: boolean }) {
  const t = useText(desktopText);
  const [desk, setDesk] = useState<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(true);
  return (
    <div ref={setDesk} className="relative overflow-hidden dither" style={{ width: 652, height: 456 }}>
      <AlertDialog
        open={open}
        onOpenChange={setOpen}
        title={t.shutDownQuestion(OS_NAME)}
        actions={[{ label: t.cancel }, { label: t.shutDownButton, default: true }]}
        container={container ? desk : undefined}
      />
    </div>
  );
}

export const Alert: StoryObj = {
  render: () => <AlertDemo container />,
  play: async ({ canvasElement, globals }) => {
    await expect(await within(canvasElement.ownerDocument.body).findByRole("alertdialog", { name: desktopText[storyLocale(globals)].shutDownQuestion(OS_NAME) })).toBeInTheDocument();
  },
};
