import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { DEFAULT_SETTINGS, useSettings } from "../../core/settings";
import { commonText } from "../../i18n/common";
import { openSectors } from "../desktop/apps/launch";
import { Desktop } from "../desktop/desktop";
import { REGISTRY } from "../desktop/registry";
import { useWindows } from "../desktop/windows/store";
import { Crt } from "../crt";
import { storyLocale } from "../story-locale";
import { GameView, type GameViewProps } from "./game-view";
import { said } from "./describe";
import { DISK_3, DISK_3_SOLUTION, sampleFrame } from "./sample-frame";
import { gameText } from "./text";

// Sectors' window in the desktop, drawn from props: every state, with no module and no fetch. The screens are laid out by hand
// (sample-frame.ts does the program's drawing), disk 3 as the program lays it out.
const playing = sampleFrame({ ...DISK_3, moves: "DLUURUR" });
const written = sampleFrame({ ...DISK_3, moves: DISK_3_SOLUTION });

const base: GameViewProps = {
  frame: playing,
  said: said(playing.state),
  turn: 1,
  onPress: () => {},
  onPointer: () => {},
  onLoad: () => {},
  onUndo: () => {},
  onStartOver: () => {},
};

function Sectors({ view }: { view: Partial<GameViewProps> }) {
  // Once, before the first paint, so the window is there when the play function runs; Storybook's UI doesn't reset the store
  // between stories as Vitest does.
  const [registry] = useState(() => {
    useWindows.setState(useWindows.getInitialState(), true);
    useSettings.setState(DEFAULT_SETTINGS);
    useWindows.getState().setDesk({ w: 640, h: 700 });
    openSectors();
    return { ...REGISTRY, sectors: () => <GameView {...base} {...view} /> };
  });
  return <Desktop registry={registry} />;
}

const meta = {
  title: "OS/Sectors",
  component: Sectors,
  decorators: [
    (Story) => (
      <div className="h-180 w-160">
        <Crt>
          <Story />
        </Crt>
      </div>
    ),
  ],
} satisfies Meta<typeof Sectors>;
export default meta;

type Story = StoryObj<typeof meta>;

const sectors = (canvasElement: HTMLElement, globals: Record<string, unknown>) => within(canvasElement).getByRole("dialog", { name: commonText[storyLocale(globals)].sectors });
const words = (globals: Record<string, unknown>) => gameText[storyLocale(globals)];

/** Before the program has run: the screen empty, the info line `-`, nothing to pick or undo. */
export const Loading: Story = {
  args: { view: { frame: null, said: null } },
  play: async ({ canvasElement, globals }) => {
    const win = sectors(canvasElement, globals);
    await expect(within(win).getByRole("button", { name: "-" })).toBeDisabled();
    await expect(within(win).getByRole("button", { name: words(globals).undo })).toBeDisabled();
    await expect(within(win).getByRole("status")).toHaveTextContent("");
  },
};

/** Disk 3 part-written: the stroke in inverse video, the bad sectors dim, the head `[@]` at its end, the status where it stands. */
export const Playing: Story = {
  args: { view: {} },
  play: async ({ canvasElement, globals }) => {
    const t = words(globals);
    const win = sectors(canvasElement, globals);
    await expect(within(win).getByRole("status")).toHaveTextContent(t.at(1, 3));
    await expect(within(win).getByRole("group", { name: t.screen })).toBeInTheDocument();
    await expect(within(win).getByRole("button", { name: t.startOver })).toHaveAttribute("data-default");
  },
};

/** The disk written: the status says so, and Enter would open the next. */
export const Written: Story = {
  args: { view: { frame: written, said: said(written.state) } },
  play: async ({ canvasElement, globals }) => {
    await expect(within(sectors(canvasElement, globals)).getByRole("status")).toHaveTextContent(words(globals).diskWritten);
  },
};

/** The game could not be loaded. */
export const Failed: Story = {
  args: { view: { frame: null, said: null, failed: true } },
  play: async ({ canvasElement, globals }) => {
    await expect(within(sectors(canvasElement, globals)).getByRole("status")).toHaveTextContent(words(globals).noGame);
  },
};

/** The program stopped (a build that failed, a fault): said plainly, the last frame left as it was. */
export const Stopped: Story = {
  args: { view: { said: { kind: "stopped", fault: { kind: "faulted", ip: 0x123, vector: 1 } } } },
  play: async ({ canvasElement, globals }) => {
    await expect(within(sectors(canvasElement, globals)).getByRole("status")).toHaveTextContent(words(globals).faulted("$0123"));
  },
};

/** The picker open: the 12 disks, the open one marked. */
export const PickerOpen: Story = {
  args: { view: {} },
  play: async ({ canvasElement, globals }) => {
    const t = words(globals);
    await userEvent.click(within(sectors(canvasElement, globals)).getByRole("button", { name: t.pick(3) }));
    await expect(await within(canvasElement).findAllByRole("menuitemradio")).toHaveLength(12);
    await expect(within(canvasElement).getByRole("menuitemradio", { name: t.pick(3) })).toHaveAttribute("aria-checked", "true");
  },
};
