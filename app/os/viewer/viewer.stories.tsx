import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { DEFAULT_SETTINGS, useSettings } from "../../core/settings";
import { Crt } from "../crt";
import { storyLocale } from "../story-locale";
import { desktopText } from "../desktop/text";
import { viewerText } from "./text";
import { Desktop } from "../desktop/desktop";
import { openViewer } from "../desktop/apps/launch";
import { useWindows } from "../desktop/windows/store";

// The viewer in the desktop's 652x480 frame.
function ViewerDesk({ slug }: { slug: string }) {
  useState(() => {
    useWindows.setState(useWindows.getInitialState(), true);
    useSettings.setState(DEFAULT_SETTINGS);
    useWindows.getState().setDesk({ w: 652, h: 456 });
    openViewer(slug);
  });
  return <Desktop />;
}

const meta = {
  title: "OS/Viewer",
  component: ViewerDesk,
  args: { slug: "hundo" },
  decorators: [
    (Story) => (
      <div className="h-120 w-163">
        <Crt>
          <Story />
        </Crt>
      </div>
    ),
  ],
} satisfies Meta<typeof ViewerDesk>;
export default meta;
type Story = StoryObj<typeof meta>;

/** The window on the desktop: the count in its info line, the caption and the buttons under the picture; previous is dim. */
export const Window: Story = {
  play: async ({ canvasElement, globals }) => {
    const locale = storyLocale(globals);
    const t = viewerText[locale];
    const viewer = await within(canvasElement).findByRole("dialog", { name: desktopText[locale].screenshotsTitle("Hundo") });
    await expect(within(viewer).getByText(t.count(1, 3))).toBeInTheDocument();
    await expect(within(viewer).getByRole("button", { name: t.previous })).toBeDisabled();
  },
};

/** A phone-sized picture in the same box, which keeps its size. */
export const WindowPhonePicture: Story = {
  play: async ({ canvasElement, globals }) => {
    const locale = storyLocale(globals);
    const t = viewerText[locale];
    const viewer = await within(canvasElement).findByRole("dialog", { name: desktopText[locale].screenshotsTitle("Hundo") });
    await userEvent.click(within(viewer).getByRole("button", { name: t.next }));
    await userEvent.click(within(viewer).getByRole("button", { name: t.next }));
    await expect(within(viewer).getByText(t.count(3, 3))).toBeInTheDocument();
    await expect(within(viewer).getByRole("button", { name: t.next })).toBeDisabled();
  },
};
