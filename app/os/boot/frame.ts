import { logSpans, type Span } from "./script";
import type { Phase, Timeline } from "./timeline";

// One frame of the boot, a pure function of the time (mockups/boot.html's `render`, sequence A). The component draws it and nothing
// else decides what is on screen, so a test can ask for any moment and a frame is the same however it was reached.

export type Beam = {
  /** The line's width as a fraction of the tube's. */
  width: number;
  /** Its height in px. */
  height: number;
  opacity: number;
};

export type BootFrame = {
  phase: Phase;
  /** Black bars from the top and from the bottom, each this many percent of the tube's height: the picture closing. */
  bars: number;
  /** An opaque black layer over everything: the tube is off or warming up. */
  cover: boolean;
  /** The brightness layer's band: this many percent are cut from the top and from the bottom (50 is none of it). */
  band: number;
  /** The brightness layer's opacity. */
  tint: number;
  beam: Beam | null;
  /** 0 to 1: how far the text's wider glow still is from settling, after the raster opens. */
  bloom: number;
  /** The log's text while it is on screen, one run of inline text after another. */
  log: Span[] | null;
  /** Whether the block cursor shows after the log's last character. */
  cursor: boolean;
};

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => 1 - (1 - clamp(x)) ** 2;
const between = (x: number, from: number, to: number) => clamp((x - from) / (to - from));

/** The off phase's share where the picture is still there: the rest is the line becoming a dot. */
const CLOSING = 0.42;
/** After the raster has opened the brightness and the glow settle over this long. */
const SETTLE_MS = 700;
const CURSOR_MS = 265;

const BASE: BootFrame = { phase: "log", bars: 0, cover: false, band: 50, tint: 0, beam: null, bloom: 0, log: null, cursor: false };

/**
 * The frame at time `t`. Past the end it is the last one, held: the log complete under its cover, which is what shows if the desktop's
 * code isn't there yet when the boot ends or is skipped (never the boot screen: the tube stays dark and the log stays on it).
 */
export function bootFrame(timeline: Timeline, t: number): BootFrame {
  const { segments } = timeline;
  const segment = [...segments].reverse().find((s) => t >= s.start) ?? segments[0]!;
  const u = Math.max(0, t - segment.start);
  const x = segment.duration ? Math.min(1, u / segment.duration) : 1;
  const frame: BootFrame = { ...BASE, phase: segment.phase };

  switch (segment.phase) {
    case "off":
      if (x < CLOSING) {
        frame.bars = 50 * ease(x / CLOSING);
        frame.band = frame.bars;
        frame.tint = 0.3 * (x / CLOSING);
      } else {
        const y = (x - CLOSING) / (1 - CLOSING);
        frame.cover = true;
        frame.beam = y < 0.5 ? { width: 1 - 0.992 * ease(y / 0.5), height: 2, opacity: 1 } : { width: 0.008, height: 4, opacity: 1 - between(y, 0.5, 1) };
      }
      break;
    case "dark":
      frame.cover = true;
      break;
    case "on": {
      frame.cover = true;
      if (x < 0.16) frame.beam = { width: 0.008, height: 2 + 3 * ease(x / 0.16), opacity: ease(x / 0.16) };
      else if (x < 0.4) frame.beam = { width: 0.008 + 0.992 * ease((x - 0.16) / 0.24), height: 2, opacity: 1 };
      else frame.beam = { width: 1, height: 2, opacity: 1 - between(x, 0.4, 0.6) };
      frame.band = x < 0.4 ? 50 : 50 * (1 - ease((x - 0.4) / 0.32));
      break;
    }
    case "log": {
      frame.cover = true;
      frame.band = 0;
      frame.log = logSpans(timeline.log, u);
      frame.cursor = u >= segment.duration || u < timeline.log.last || Math.floor((u - timeline.log.last) / CURSOR_MS) % 2 === 0;
      break;
    }
  }

  // The afterglow of the raster opening: the screen's brightness and the text's bloom settle from where the line has opened.
  const on = segments.find((s) => s.phase === "on");
  if (on) {
    const r = t - (on.start + 0.4 * on.duration);
    if (r >= 0 && r < SETTLE_MS) {
      const f = (1 - r / SETTLE_MS) ** 2;
      frame.tint = 0.32 * f;
      frame.bloom = f;
    }
  }
  return frame;
}
