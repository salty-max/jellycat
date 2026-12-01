import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { DEFAULT_SETTINGS, useSettings } from "../../core/settings";
import { commonText } from "../../i18n/common";
import { openBitmap } from "../desktop/apps/launch";
import { Desktop } from "../desktop/desktop";
import { REGISTRY } from "../desktop/registry";
import { useWindows } from "../desktop/windows/store";
import { Crt } from "../crt";
import { storyLocale } from "../story-locale";
import { BitmapWindow } from "./bitmap-window";
import { type Point } from "./model";
import { newSession, type Said, type Session } from "./session";
import { bitmapText } from "./text";

// Bitmap's window in the desktop: empty, with a drawing (the mockup's, made by the tools themselves), a line's first corner waiting, and
// Copy refused. Each runs under the three phosphors and in French, with axe.

/** The mockup's drawing (#d-bitmap), made by the model's own tools: three boxes filled with three patterns, a line and a wave. */
function picture(): Session {
  const session = newSession();
  const { drawing } = session;
  const shape = (kind: "line" | "box", from: Point, to: Point) => {
    drawing.begin();
    drawing.preview(kind, from, to, "ink");
    drawing.commit();
  };
  shape("box", { x: 6, y: 6 }, { x: 58, y: 40 });
  drawing.fill({ x: 30, y: 20 }, "checks");
  shape("box", { x: 68, y: 10 }, { x: 120, y: 46 });
  drawing.fill({ x: 90, y: 30 }, "diagonal");
  shape("box", { x: 20, y: 50 }, { x: 52, y: 84 });
  drawing.fill({ x: 30, y: 70 }, "dots");
  shape("line", { x: 6, y: 90 }, { x: 122, y: 56 });
  drawing.begin();
  let last = { x: 62, y: 74 };
  for (let x = 62; x <= 122; x++) {
    const next = { x, y: Math.round(74 + 7 * Math.sin((x - 62) / 6)) };
    drawing.pencil(last, next, "ink");
    last = next;
  }
  drawing.commit();
  return { ...session, tool: "fill", pattern: "diagonal", cursor: { x: 90, y: 30 } };
}

function Bitmap({ session, said }: { session: () => Session; said?: Said }) {
  // Once, before the first paint, so the window is there when the play function runs.
  const [registry] = useState(() => {
    useWindows.setState(useWindows.getInitialState(), true);
    useSettings.setState(DEFAULT_SETTINGS);
    useWindows.getState().setDesk({ w: 1024, h: 634 });
    openBitmap();
    const made = session();
    return { ...REGISTRY, bitmap: ({ windowId }: { windowId: string }) => <BitmapWindow windowId={windowId} session={made} said={said} /> };
  });
  return <Desktop registry={registry} />;
}

const meta = {
  title: "OS/Bitmap",
  component: Bitmap,
  decorators: [
    (Story) => (
      <div className="h-170 w-5xl">
        <Crt>
          <Story />
        </Crt>
      </div>
    ),
  ],
} satisfies Meta<typeof Bitmap>;
export default meta;

type Story = StoryObj<typeof meta>;

const bitmap = (canvasElement: HTMLElement, globals: Record<string, unknown>) => within(canvasElement).getByRole("dialog", { name: commonText[storyLocale(globals)].bitmap });
const words = (globals: Record<string, unknown>) => bitmapText[storyLocale(globals)];

/** A new drawing: paper, the pencil and ink picked, nothing said. */
export const Empty: Story = {
  args: { session: newSession },
  play: async ({ canvasElement, globals }) => {
    const t = words(globals);
    const win = within(bitmap(canvasElement, globals));
    await expect(win.getByRole("application", { name: t.drawing })).toBeInTheDocument();
    await expect(win.getByRole("radio", { name: t.pencil })).toHaveAttribute("aria-checked", "true");
    await expect(win.getByRole("radio", { name: t.ink })).toHaveAttribute("aria-checked", "true");
    await expect(win.getByRole("status")).toHaveTextContent("");
  },
};

/** The mockup's drawing, Fill and Diagonal picked, as #d-bitmap shows it. */
export const Drawing: Story = {
  args: { session: picture },
  play: async ({ canvasElement, globals }) => {
    const t = words(globals);
    const win = within(bitmap(canvasElement, globals));
    await expect(win.getByText(`${t.fill}, ${t.diagonal}`)).toBeInTheDocument();
    await expect(win.getByText("x 90, y 30")).toBeInTheDocument();
    await expect(win.getByRole("application").querySelectorAll("path[d]:not([d=''])").length).toBeGreaterThan(80);
  },
};

/** A line's first corner set with the keys, the line following the cursor to where the second would go. */
export const CornerWaiting: Story = {
  args: { session: () => ({ ...picture(), tool: "line", pattern: "ink", cursor: { x: 70, y: 60 } }) },
  play: async ({ canvasElement, globals }) => {
    const t = words(globals);
    const win = within(bitmap(canvasElement, globals));
    win.getByRole("application").focus();
    await userEvent.keyboard(" ");
    // The status's words with their spaces as one, as toHaveTextContent reads the element's (French's no-break space before `:`).
    await expect(win.getByRole("status")).toHaveTextContent(t.corner(70, 60).replace(/\s+/g, " "));
    await userEvent.keyboard("{Shift>}{ArrowRight}{ArrowRight}{ArrowUp}{/Shift}");
    await expect(win.getByText("x 86, y 52")).toBeInTheDocument();
    // The cursor's place is said once the moves have settled: the drawing holds paper there (the line's preview left out).
    await waitFor(() => expect(win.getByRole("status")).toHaveTextContent(t.onPaper(86, 52)));
  },
};

/** Copy, where the browser refused it: the status says so. */
export const CopyRefused: Story = {
  args: { session: picture, said: { kind: "refused" } },
  play: async ({ canvasElement, globals }) => {
    await expect(within(bitmap(canvasElement, globals)).getByRole("status")).toHaveTextContent(words(globals).copyRefused);
  },
};
