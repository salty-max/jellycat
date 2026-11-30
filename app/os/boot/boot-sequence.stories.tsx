import type { Meta, StoryObj } from "@storybook/react-vite";
import { useLocale } from "../../i18n/locale";
import { BootScreen } from "../boot-screen";
import { Crt } from "../crt";
import { bootFacts, fsWalk, type Machine } from "./facts";
import { bootFrame } from "./frame";
import { BootLayer } from "./boot-sequence";
import { logScript } from "./script";
import { buildTimeline, type BootMode } from "./timeline";

// The boot's layers over the tube at the moments it passes through, each a pure frame of the time (the sequence itself runs on the
// page's clock: e2e/boot.spec.ts plays it). A fixed machine, so a story always says the same, in the story's language.
const machine: Machine = { memory: 8, processors: 10, width: 1512, height: 982, now: new Date("2026-11-26T23:55:22") };

function Frame({ mode, phase, share }: { mode: BootMode; phase: string; share: number }) {
  const locale = useLocale();
  const timeline = buildTimeline(mode, logScript(bootFacts(machine, locale), fsWalk(), locale));
  const segment = timeline.segments.find((s) => s.phase === phase)!;
  return (
    <div className="h-120 w-163">
      <Crt>
        <BootScreen />
        <BootLayer frame={bootFrame(timeline, segment.start + share * segment.duration)} />
      </Crt>
    </div>
  );
}

const meta = { title: "OS/Boot", component: Frame, parameters: { layout: "centered" } } satisfies Meta<typeof Frame>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Closing: Story = { args: { mode: "restart", phase: "off", share: 0.25 } };
export const Dot: Story = { args: { mode: "load", phase: "on", share: 0.1 } };
export const Line: Story = { args: { mode: "load", phase: "on", share: 0.35 } };
export const RasterOpening: Story = { args: { mode: "load", phase: "on", share: 0.55 } };
export const LogBanner: Story = { args: { mode: "load", phase: "log", share: 0.05 } };
export const LogWalk: Story = { args: { mode: "load", phase: "log", share: 0.6 } };
export const LogDone: Story = { args: { mode: "load", phase: "log", share: 0.95 } };
