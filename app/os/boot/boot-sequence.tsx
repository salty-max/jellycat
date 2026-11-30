import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useLocale } from "../../i18n/locale";
import { playCue } from "../sound/sound";
import { bootFacts, fsWalk, readMachine } from "./facts";
import { bootFrame, type BootFrame } from "./frame";
import { logScript } from "./script";
import { buildTimeline, type BootMode } from "./timeline";
import "./boot-sequence.css";

export type BootSequenceProps = {
  mode: BootMode;
  /** A restart: the picture has closed and the tube is dark, so the layout may swap the desktop for the boot screen under it. */
  onCovered: () => void;
  /**
   * The boot is over, played out or skipped. It stays mounted, its last frame held (the log, complete, over the dark tube), until the
   * layout takes it away once the desktop shows: the old boot screen never comes back under it.
   */
  onDone: () => void;
};

/** A key that is only a modifier, or part of a browser's shortcut, isn't "a key" to skip with. */
const skips = (event: KeyboardEvent) => !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey && !["Shift", "Control", "Alt", "Meta"].includes(event.key);

/**
 * The boot, drawn over the tube: the picture closes (a restart), the tube is dark, a dot becomes a line and the line the raster, the
 * log types out and is held, complete, until the desktop shows. Every frame is `bootFrame` of the time since it mounted. It is decoration:
 * `aria-hidden`, taking no clicks and no focus, with no live region, so a screen reader hears the page's `h1` (the boot screen,
 * which the layout keeps mounted under it) and none of the log. A key or a click skips it.
 */
export function BootSequence({ mode, onCovered, onDone }: BootSequenceProps) {
  const locale = useLocale();
  const [timeline] = useState(() => buildTimeline(mode, logScript(bootFacts(readMachine(), locale), fsWalk(), locale)));
  const [t, setT] = useState(0);
  // The latest callbacks, so the loop below starts once.
  const handlers = useRef({ onCovered, onDone });
  useEffect(() => {
    handlers.current = { onCovered, onDone };
  });

  useEffect(() => {
    const started = performance.now();
    let frame = 0;
    let covered = timeline.covered === 0;
    let beeped = false;
    let over = false;
    const log = timeline.segments.find((segment) => segment.phase === "log")!;
    const stop = () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("pointerdown", onPointer, true);
    };
    const finish = () => {
      if (over) return;
      over = true;
      stop();
      setT(timeline.total);
      if (!covered) handlers.current.onCovered();
      handlers.current.onDone();
    };
    const tick = () => {
      const elapsed = performance.now() - started;
      if (!covered && elapsed >= timeline.covered) {
        covered = true;
        handlers.current.onCovered();
      }
      // A beep when the log ends: with sound on, and only once a click or a key has woken the audio (so never on a page's first load).
      if (!beeped && elapsed >= log.start + timeline.log.beep) {
        beeped = true;
        playCue("post");
      }
      if (elapsed >= timeline.total) return finish();
      setT(elapsed);
      frame = requestAnimationFrame(tick);
    };
    // The click or key that started a restart is not a skip: events from before this mounted don't count.
    // The skip is the boot's: a key or a click that ends it doesn't also reach the desktop still under the picture.
    const onKey = (event: KeyboardEvent) => {
      if (event.timeStamp <= started || !skips(event)) return;
      event.preventDefault();
      event.stopPropagation();
      finish();
    };
    const onPointer = (event: PointerEvent) => {
      if (event.timeStamp <= started) return;
      event.stopPropagation();
      // The click that follows this press is the boot's too; the swallower goes once the press has ended, with or without a click
      // (a touch that turned into a scroll leaves none, and must not eat the next real one).
      const swallow = (click: Event) => click.stopPropagation();
      const release = () => {
        document.removeEventListener("pointerup", release, true);
        document.removeEventListener("pointercancel", release, true);
        // A touch's click comes from a later gesture event, not the same dispatch as `pointerup`: give it a moment.
        setTimeout(() => document.removeEventListener("click", swallow, true), 300);
      };
      document.addEventListener("click", swallow, true);
      document.addEventListener("pointerup", release, true);
      document.addEventListener("pointercancel", release, true);
      finish();
    };
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("pointerdown", onPointer, true);
    frame = requestAnimationFrame(tick);
    return () => {
      over = true;
      stop();
    };
  }, [timeline]);

  return <BootLayer frame={bootFrame(timeline, t)} />;
}

/** One frame, drawn: the layers over the tube. A story shows it at the moments the sequence passes through. */
export function BootLayer({ frame }: { frame: BootFrame }) {
  const glow: CSSProperties | undefined = frame.bloom ? { textShadow: `0 0 ${2 + 6 * frame.bloom}px var(--phosphor-fg), 0 0 2px var(--phosphor-dim)` } : undefined;

  return (
    <div aria-hidden="true" data-boot={frame.phase} className="boot-fx">
      {frame.bars > 0 && (
        <>
          <div className="boot-bar" style={{ top: 0, height: `${frame.bars}%` }} />
          <div className="boot-bar" style={{ bottom: 0, height: `${frame.bars}%` }} />
        </>
      )}
      {frame.cover && <div className="boot-cover" />}
      {frame.log && (
        // One block, its text inline runs, never a block per line: Chrome sizes a text block by its first paint, so this is
        // never the largest contentful paint itself (the desktop's first large text is), and CLS stays 0.
        <div className="boot-log" style={glow}>
          {frame.log.map((span, index) => (span.dim ? <span key={index} className="text-phosphor-dim">{span.text}</span> : span.text))}
          {/* A new element for each place it stands: one element moving right as the text grows is a layout shift to Chrome (CLS 0.0007). */}
          <span key={frame.log.reduce((length, span) => length + span.text.length, 0)} className="boot-cursor" data-off={frame.cursor ? undefined : ""} />
        </div>
      )}
      {frame.tint > 0 && <div className="boot-tint" style={{ opacity: frame.tint, clipPath: `inset(${frame.band}% 0)` }} />}
      {frame.beam && (
        <div className="boot-beam" style={{ width: `${frame.beam.width * 100}%`, minWidth: frame.beam.height, height: frame.beam.height, opacity: frame.beam.opacity }} />
      )}
    </div>
  );
}
