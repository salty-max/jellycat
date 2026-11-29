import type { LogScript } from "./script";

/** `load`: a first load in a tab, from the prerendered boot screen. `restart`: Special > Restart or the shut-down screen's click, from the desktop. */
export type BootMode = "load" | "restart";

/** off: the picture closes to a line and the line to a dot. dark. on: a dot, a line, the raster opening. log. still: the boot screen again. */
export type Phase = "off" | "dark" | "on" | "log" | "still";

export type Segment = { phase: Phase; start: number; duration: number };

export type Timeline = {
  segments: readonly Segment[];
  /** The whole boot, in ms from its start. */
  total: number;
  /** When the picture is all dark: a restart swaps the desktop for the boot screen under it then (0 on a load). */
  covered: number;
  log: LogScript;
};

/** The phases' lengths in ms (the mockup's sequence A at its standard length); the log's own comes from its script. */
export const PHASE_MS = { off: 520, dark: 260, on: 700, still: 700 } as const;

export function buildTimeline(mode: BootMode, log: LogScript): Timeline {
  const order: [Phase, number][] = [
    ...(mode === "restart" ? ([["off", PHASE_MS.off]] as [Phase, number][]) : []),
    ["dark", PHASE_MS.dark],
    ["on", PHASE_MS.on],
    ["log", log.duration],
    ["still", PHASE_MS.still],
  ];
  let start = 0;
  const segments = order.map(([phase, duration]) => {
    const segment = { phase, start, duration };
    start += duration;
    return segment;
  });
  return { segments, total: start, covered: mode === "restart" ? PHASE_MS.off : 0, log };
}
