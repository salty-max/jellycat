import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { loadReadme } from "../../core/readme";
import { Crt } from "../crt";
import { storyLocale } from "../story-locale";
import { Shell } from "./shell";
import { shellUiText } from "./text";

// The shell fills its box: the desktop's Terminal window.
const meta = {
  title: "OS/Shell",
  component: Shell,
  decorators: [
    (Story) => (
      <div className="h-[480px] w-[652px]">
        <Crt>
          <Story />
        </Crt>
      </div>
    ),
  ],
} satisfies Meta<typeof Shell>;

export default meta;
type Story = StoryObj<typeof meta>;

// The prompt's field, the only text box, whatever its name in the story's language.
const input = (canvas: ReturnType<typeof within>) => canvas.getByRole("textbox");

/** First paint: the welcome and the prompt, the cursor hollow because nothing has the focus. */
export const Fresh: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(input(canvas)).not.toHaveFocus();
    // 16px keeps iOS from zooming in on the field.
    await expect(parseFloat(getComputedStyle(input(canvas)).fontSize)).toBeGreaterThanOrEqual(16);
  },
};

/** Commands run: a directory listing with names as links, a project's card, and the theme changed. */
export const AfterCommands: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(input(canvas));
    await userEvent.type(input(canvas), "cd projects/web{Enter}ls{Enter}open hundo{Enter}");
    await expect(canvas.getByRole("link", { name: "farseer/" })).toBeInTheDocument();
    await expect(canvas.getByRole("button", { name: "~/projects/web/hundo/README" })).toBeInTheDocument();
  },
};

/** The prompt without the focus: the block cursor turns hollow. */
export const Unfocused: Story = {
  play: async (context) => {
    await AfterCommands.play?.(context);
    input(within(context.canvasElement)).blur();
  },
};

/** `cat` prints a README as real headings, lists and code. */
export const Cat: Story = {
  play: async ({ canvasElement, globals }) => {
    await loadReadme("hundo", storyLocale(globals)); // the chunk is in before the command asks for it, so the run doesn't race the network
    const canvas = within(canvasElement);
    await userEvent.click(input(canvas));
    await userEvent.type(input(canvas), "cat ~/projects/web/hundo/README{Enter}");
    // Storybook's test environment doesn't retry a suspended README by itself (a browser does): a keystroke renders the log again.
    await userEvent.type(input(canvas), "x");
    await expect(await canvas.findByRole("heading", { level: 2, name: "Hundo" })).toBeInTheDocument();
  },
};

/** `less` pages a README full screen: the path in the border, the position, the key bar. */
export const Pager: Story = {
  play: async ({ canvasElement, globals }) => {
    await loadReadme("hundo", storyLocale(globals)); // the chunk is in before the command asks for it, so the run doesn't race the network
    const canvas = within(canvasElement);
    await userEvent.click(input(canvas));
    await userEvent.type(input(canvas), "less ~/projects/web/hundo/README{Enter}");
    await expect(await canvas.findByRole("heading", { level: 2, name: "Hundo" })).toBeInTheDocument();
    await userEvent.keyboard("{Space}");
  },
};

/** `browse` stands in a placeholder until the host plugs its views into the full-screen slot. */
export const Browse: Story = {
  play: async ({ canvasElement, globals }) => {
    const canvas = within(canvasElement);
    await userEvent.click(input(canvas));
    await userEvent.type(input(canvas), "browse{Enter}");
    await expect(canvas.getByText(shellUiText[storyLocale(globals)].placeholder)).toBeInTheDocument();
  },
};
