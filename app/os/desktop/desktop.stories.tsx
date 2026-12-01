import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, within } from "storybook/test";
import { plainText, studioReadme } from "../../core/studio";
import { commonText } from "../../i18n/common";
import { useLocale } from "../../i18n/locale";
import { Crt } from "../crt";
import { storyLocale } from "../story-locale";
import { Desktop } from "./desktop";
import type { AppProps } from "./registry";
import { desktopText } from "./text";
import { useWindows, type OpenOptions } from "./windows/store";

// The assembled desktop at the mockup's frame (652x480): what a wide screen shows once the boot screen is gone.
const Text = ({ text }: AppProps & { text: string }) => <p className="whitespace-pre-wrap">{text}</p>;
const registry = { text: Text };

// A window's `name` titles it with one of the desktop's names, and `readme` fills it with the studio's lead, in the story's language.
type StoryWindow = Omit<OpenOptions, "title"> & { name: "projects" | "readme"; readme?: boolean };

function Booted({ windows = [] }: { windows?: StoryWindow[] }) {
  const locale = useLocale();
  // Once, before the first paint, so the windows are there when the play function runs; Storybook's UI doesn't reset the store
  // between stories as Vitest does.
  useState(() => {
    useWindows.setState(useWindows.getInitialState(), true);
    useWindows.getState().setDesk({ w: 652, h: 456 });
    for (const { name, readme, ...window } of windows) {
      const props = readme ? { text: plainText(studioReadme(locale)) } : window.props;
      useWindows.getState().open({ ...window, title: commonText[locale][name], props });
    }
  });
  return <Desktop registry={registry} />;
}

const meta = {
  title: "OS/Desktop",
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

/** No window of the story's own: the desktop opens its composition (the Readme, the Terminal, Projects), whose apps this story's registry
 * doesn't hold, so only the menu bar and the icons show. */
export const Empty: Story = {
  play: async ({ canvasElement, globals }) => {
    await expect(within(canvasElement).getByRole("listbox", { name: desktopText[storyLocale(globals)].desktop })).toBeInTheDocument();
  },
};

/** Two windows: Projects behind with a plain title bar, the Readme in front with its striped one. */
export const Windows: Story = {
  args: {
    windows: [
      { id: "projects", app: "text", name: "projects", size: { w: 380, h: 232 }, props: { text: "Behind." } },
      { id: "readme", app: "text", name: "readme", size: { w: 340, h: 210 }, readme: true },
    ],
  },
  play: async ({ canvasElement, globals }) => {
    await expect(within(canvasElement).getByRole("dialog", { name: commonText[storyLocale(globals)].readme })).toBeInTheDocument();
  },
};
