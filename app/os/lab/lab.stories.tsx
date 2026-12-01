import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { DEFAULT_SETTINGS, useSettings } from "../../core/settings";
import type { Printed, Program } from "../../lab/run";
import { describeOutcome } from "./describe";
import { Crt } from "../crt";
import { commonText } from "../../i18n/common";
import { storyLocale } from "../story-locale";
import { openLab } from "../desktop/apps/launch";
import { Desktop } from "../desktop/desktop";
import { REGISTRY } from "../desktop/registry";
import { useWindows } from "../desktop/windows/store";
import { LabView, type LabViewProps } from "./lab-view";
import { labText } from "./text";

// The Lab's window in the desktop, at the mockup's frame (652x480), drawn from props: every state, with no module and no fetch.
// The program is gero's examples/lang/fizzbuzz.gr as samples.json holds it in release v0.5.5; the other names are the manifest's.
const FIZZBUZZ = `-- fizzbuzz.gr — the classic, in Gero.
--
-- Prints 1..15, replacing multiples of 3 with "Fizz", of 5 with
-- "Buzz", and of both with "FizzBuzz". Exercises a \`for\` range loop,
-- the \`if\`/\`elif\`/\`else\` chain, the \`%\` operator, and \`print\` of both
-- integers and strings.
--
-- Run:
--   gero compile fizzbuzz.gr -o fizzbuzz.gx
--   gero run fizzbuzz.gx
def main()
  for i in 1..16
    if i % 15 == 0
      print "FizzBuzz"
    elif i % 3 == 0
      print "Fizz"
    elif i % 5 == 0
      print "Buzz"
    else
      print i
    end
  end
end
`;
const program = (name: string, lang: "gr" | "gas", text = ""): Program => ({ name, lang, entry: `${name}.${lang}`, files: [{ name: `${name}.${lang}`, text }] });
const PROGRAMS = [
  ...["collatz", "factorial", "fibonacci"].map((name) => program(name, "gr")),
  program("fizzbuzz", "gr", FIZZBUZZ),
  ...["gcd", "rock_paper_scissors", "shapes"].map((name) => program(name, "gr")),
  // `banks` is three files, the editor holds its `main.gas`: the picker names it by its name.
  { ...program("banks", "gas"), entry: "main.gas", files: [{ name: "bank0_greet.gas", text: "" }, { name: "bank1_excite.gas", text: "" }, { name: "main.gas", text: "" }] },
  ...["counter", "fib", "hello", "save"].map((name) => program(name, "gas")),
];
const OUTPUT: Printed = { text: "Fizz\nBuzz\n11\nFizz\n13\n14\nFizzBuzz", cut: false };
const HALTED = { kind: "ended", outcome: { kind: "halted", steps: 1076 } } as const;

const base: LabViewProps = {
  version: "0.5.5",
  programs: PROGRAMS,
  program: PROGRAMS[3],
  text: FIZZBUZZ,
  onText: () => {},
  onPick: () => {},
  status: "idle",
  state: { kind: "none" },
  output: { text: "", cut: false },
  onRun: () => {},
  onStop: () => {},
  onReset: () => {},
};

function Lab({ view }: { view: Partial<LabViewProps> }) {
  // Once, before the first paint, so the window is there when the play function runs; Storybook's UI doesn't reset the store
  // between stories as Vitest does.
  const [registry] = useState(() => {
    useWindows.setState(useWindows.getInitialState(), true);
    useSettings.setState(DEFAULT_SETTINGS);
    useWindows.getState().setDesk({ w: 652, h: 456 });
    openLab();
    return { ...REGISTRY, lab: () => <LabView {...base} {...view} /> };
  });
  return <Desktop registry={registry} />;
}

const meta = {
  title: "OS/Lab",
  component: Lab,
  decorators: [
    (Story) => (
      <div className="h-120 w-163">
        <Crt>
          <Story />
        </Crt>
      </div>
    ),
  ],
} satisfies Meta<typeof Lab>;
export default meta;

type Story = StoryObj<typeof meta>;

const lab = (canvasElement: HTMLElement, globals: Record<string, unknown>) => within(canvasElement).getByRole("dialog", { name: commonText[storyLocale(globals)].lab });
const words = (globals: Record<string, unknown>) => labText[storyLocale(globals)];

/** The programs are still being fetched: nothing to show, nothing to run. */
export const Loading: Story = {
  args: { view: { programs: null, program: null, text: "" } },
  play: async ({ canvasElement, globals }) => {
    const t = words(globals);
    const win = lab(canvasElement, globals);
    await expect(within(win).getByRole("textbox", { name: t.program })).toHaveAttribute("readonly");
    await expect(within(win).getByRole("button", { name: t.reset })).toBeDisabled();
  },
};

/** Opened on fizzbuzz, before a run. */
export const Ready: Story = {
  args: { view: {} },
  play: async ({ canvasElement, globals }) => {
    const win = lab(canvasElement, globals);
    await expect(within(win).getByText("gero 0.5.5")).toBeInTheDocument();
    await expect(within(win).getByRole("button", { name: words(globals).run })).toBeInTheDocument();
  },
};

/** The program is running: the button is Stop, and the state is drawn but not announced. */
export const Running: Story = {
  args: { view: { status: "running", state: { kind: "running" }, output: { text: "1\n2\nFizz\n4", cut: false } } },
  play: async ({ canvasElement, globals }) => {
    await expect(within(lab(canvasElement, globals)).getByRole("button", { name: words(globals).stop })).toBeInTheDocument();
  },
};

/** After a run: the output, and how it ended. */
export const Halted: Story = {
  args: { view: { state: HALTED, output: OUTPUT } },
  play: async ({ canvasElement, globals }) => {
    // The matcher reads the text with its spaces made plain, the French no-break space among them.
    const t = words(globals);
    const win = lab(canvasElement, globals);
    await expect(within(win).getByRole("status")).toHaveTextContent(describeOutcome(HALTED.outcome, t).replace(/\s/g, " "));
    await expect(within(win).getByRole("log", { name: t.output })).toHaveTextContent("FizzBuzz");
  },
};

/** A build that fails prints its diagnostics as `gero check` words them. */
export const BuildError: Story = {
  args: {
    view: {
      state: {
        kind: "ended",
        outcome: { kind: "build-failed", diagnostics: [{ severity: "error", message: "expected expression", code: "E_SYNTAX_MISSING_TOKEN", file: "fizzbuzz.gr", line: 4, column: 1 }], status: 1 },
      },
      output: { text: "error: expected expression [E_SYNTAX_MISSING_TOKEN]\n  --> fizzbuzz.gr:4:1", cut: false },
    },
  },
  play: async ({ canvasElement, globals }) => {
    await expect(within(lab(canvasElement, globals)).getByRole("status")).toHaveTextContent(words(globals).buildFailed);
  },
};

/** A program that printed past the cap: the pane says on its first line that its start was cut. */
export const Cut: Story = {
  args: { view: { state: { kind: "ended", outcome: { kind: "stopped", steps: 300_000 } }, output: { text: "x".repeat(400), cut: true } } },
  play: async ({ canvasElement, globals }) => {
    await expect(within(lab(canvasElement, globals)).getByRole("log")).toHaveTextContent(words(globals).cut(64));
  },
};

/** gero.wasm trapped: the state says so, and the pane's last line gives the browser's message, in its own English. */
export const Trapped: Story = {
  args: { view: { state: { kind: "ended", outcome: { kind: "trapped", fault: { kind: "trap", message: "memory access out of bounds" } } }, output: OUTPUT } },
  play: async ({ canvasElement, globals }) => {
    const t = words(globals);
    const win = lab(canvasElement, globals);
    await expect(within(win).getByRole("status")).toHaveTextContent(t.trapped);
    await expect(within(win).getByText("memory access out of bounds")).toHaveAttribute("lang", "en");
  },
};

/** The picker open: Gero's programs, a separator, the assembly ones. */
export const PickerOpen: Story = {
  args: { view: { state: HALTED, output: OUTPUT } },
  play: async ({ canvasElement, globals }) => {
    await userEvent.click(within(lab(canvasElement, globals)).getByRole("button", { name: "fizzbuzz.gr" }));
    const items = await within(canvasElement).findAllByRole("menuitemradio");
    await expect(items).toHaveLength(12);
    await expect(within(canvasElement).getByRole("menuitemradio", { name: "fizzbuzz.gr" })).toHaveAttribute("aria-checked", "true");
  },
};
