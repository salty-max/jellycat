import { memo, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type PointerEvent, type RefObject } from "react";
import { useText } from "../../i18n/text";
import { CHROME } from "../desktop/windows/geometry";
import { selectActive, useWindows } from "../desktop/windows/store";
import "../desktop/apps/apps.css";
import { useBitmap } from "./commands";
import { BODY, surfaceScale } from "./layout";
import { allRows, HEIGHT, isShape, PATTERN, PATTERNS, rowPath, TOOLS, WIDTH, type Drawing, type Pattern, type Point, type Rows, type Tool } from "./model";
import { encodePng, parseColour } from "./png";
import { keptSession, words, type Said, type Session } from "./session";
import { bitmapText } from "./text";
import "./bitmap.css";

/** How often the status follows the cursor as it moves: once in this long at most, the last place said at its end. */
const THROTTLE = 250;
/** The surface's frame of ink, inside its box (bitmap.css). */
const FRAME = 2;
const ROWS = Array.from({ length: HEIGHT }, (_, y) => y);

const clampPoint = ({ x, y }: Point): Point => ({ x: Math.max(0, Math.min(WIDTH - 1, x)), y: Math.max(0, Math.min(HEIGHT - 1, y)) });
const onBitmap = ({ x, y }: Point) => x >= 0 && y >= 0 && x < WIDTH && y < HEIGHT;

/** The PNG of a drawing in the colours the surface shows: its paper (the background) and its ink (the colour its rows are filled in). */
function pngOf(drawing: Drawing, surface: SVGSVGElement | null): Promise<Blob> {
  const style = surface ? getComputedStyle(surface) : null;
  const colours = { paper: parseColour(style?.backgroundColor ?? ""), ink: parseColour(style?.color ?? "") };
  return encodePng(drawing.picture, colours).then((bytes) => new Blob([bytes], { type: "image/png" }));
}

/** Save as PNG...: a link to the picture, `download="bitmap.png"`, clicked, its address let go once the download has it. */
async function download(blob: Promise<Blob>) {
  const url = URL.createObjectURL(await blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "bitmap.png";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** Copy: the picture on the clipboard, as a PNG. Rejects where the browser has no way to, or refuses. */
function toClipboard(blob: Promise<Blob>): Promise<void> {
  if (typeof ClipboardItem === "undefined" || typeof navigator.clipboard?.write !== "function") return Promise.reject(new Error("no clipboard"));
  return navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
}

/** A pattern's swatch: 16 by 8 of it at 3x, as it lays on the bitmap's own pixels from its corner. */
const Swatch = memo(function Swatch({ pattern }: { pattern: Pattern }) {
  let d = "";
  for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) if (PATTERN[pattern](x, y)) d += `M${x} ${y}h1v1h-1z`;
  return (
    <svg width="48" height="24" viewBox="0 0 16 8" shapeRendering="crispEdges" aria-hidden="true">
      <rect width="16" height="8" />
      <path d={d} />
    </svg>
  );
});

/** A radio group's arrows: the next or the previous of its radios (round from the last to the first), picked and focused. */
function arrows<T extends string>(event: KeyboardEvent<HTMLDivElement>, options: readonly T[], current: T, pick: (value: T) => void) {
  const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
  if (!step || event.altKey || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  const index = (options.indexOf(current) + step + options.length) % options.length;
  pick(options[index]!);
  event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')[index]?.focus();
}

/** The status: said as it changes, the cursor's moves no more often than THROTTLE. `turn` counts each saying, so the same is heard again. */
function useStatus() {
  const [said, setSaid] = useState<{ said: Said | null; turn: number }>({ said: null, turn: 0 });
  const last = useRef(0);
  const waiting = useRef<{ said: Said; timer: ReturnType<typeof setTimeout> } | null>(null);
  const say = useCallback((next: Said, now = true) => {
    const time = performance.now();
    if (now || time - last.current >= THROTTLE) {
      if (waiting.current) clearTimeout(waiting.current.timer);
      waiting.current = null;
      last.current = time;
      setSaid((before) => ({ said: next, turn: before.turn + 1 }));
      return;
    }
    if (waiting.current) {
      waiting.current.said = next;
      return;
    }
    const timer = setTimeout(
      () => {
        const pending = waiting.current;
        waiting.current = null;
        last.current = performance.now();
        if (pending) setSaid((before) => ({ said: pending.said, turn: before.turn + 1 }));
      },
      THROTTLE - (time - last.current),
    );
    waiting.current = { said: next, timer };
  }, []);
  useEffect(
    () => () => {
      if (waiting.current) clearTimeout(waiting.current.timer);
    },
    [],
  );
  return [said, say] as const;
}

type Stroke = { pointer: number; tool: Tool; last: Point; anchor: Point };

/**
 * Bitmap's window (docs/design.md Bitmap): the info line, the tools and the patterns, and the surface, an SVG with one path a row of the
 * bitmap, redrawn outside React for the rows a tool touched. The pointer draws (mouse, pen and touch alike); on the surface the arrows
 * move a cursor, and Space or Enter lays, sets a corner or fills. File's and Edit's items reach it through `useBitmap`.
 */
export function BitmapWindow({ windowId, session: given, said: firstSaid }: { windowId: string; session?: Session; said?: Said }) {
  const t = useText(bitmapText);
  // The page's session unless one is given (tests, stories); the handlers keep the tool, the pattern and the cursor in it as they change.
  const [session] = useState(() => given ?? keptSession());
  const live = useRef(session);
  const { drawing } = session;
  const [tool, setToolState] = useState(session.tool);
  const [pattern, setPatternState] = useState(session.pattern);
  const [place, setPlace] = useState(session.cursor);
  const [status, say] = useStatus();
  const statusId = useId();
  const surface = useRef<SVGSVGElement>(null);
  const cursorBox = useRef<SVGRectElement>(null);
  /** A line's or a box's first corner, set by the keys and waiting for the second. */
  const corner = useRef<Point | null>(null);
  const stroke = useRef<Stroke | null>(null);
  /** The cursor shows while the surface has the focus and the keys are drawing (a pointer's press hides it until the next key). */
  const focused = useRef(false);
  const keys = useRef(false);

  // The scale the window's body holds now: 4x, 3x on the smallest desktop, never a fraction.
  const body = useWindows((state) => {
    const win = state.windows[windowId];
    return win ? `${win.w - CHROME.w}x${win.h - CHROME.h}` : `${BODY.large.w}x${BODY.large.h}`;
  });
  const [bodyW, bodyH] = body.split("x").map(Number) as [number, number];
  const scale = surfaceScale({ w: bodyW, h: bodyH });

  const paintCursor = useCallback(() => {
    const box = cursorBox.current;
    if (!box) return;
    const shown = focused.current && keys.current && !stroke.current;
    box.setAttribute("visibility", shown ? "visible" : "hidden");
    if (!shown) return;
    const { x, y } = live.current.cursor;
    box.setAttribute("x", String(x));
    box.setAttribute("y", String(y));
    // Drawn inverted: paper on ink, ink on paper, as the drawing shows it now (a shape's preview included).
    box.dataset.on = drawing.at(x, y) ? "ink" : "paper";
  }, [drawing]);

  /** Redraws these rows' paths from the bits, then the cursor over them. */
  const paint = useCallback(
    (rows: Rows) => {
      const paths = surface.current?.querySelectorAll<SVGPathElement>("path.bitmap-row");
      if (paths) for (const y of rows) paths[y]?.setAttribute("d", rowPath(drawing.bits, y));
      paintCursor();
    },
    [drawing, paintCursor],
  );

  const syncUndo = useCallback(() => useBitmap.setState({ canUndo: drawing.canUndo }), [drawing]);
  const sayAt = useCallback((point: Point, now = true) => say({ kind: "at", x: point.x, y: point.y, ink: drawing.kept(point.x, point.y) === 1 }, now), [drawing, say]);

  /** Drops a corner that is waiting: its preview goes. */
  const dropCorner = useCallback(() => {
    if (!corner.current) return false;
    corner.current = null;
    paint(drawing.cancel());
    return true;
  }, [drawing, paint]);

  const undo = useCallback(() => {
    // Not in the middle of a stroke: it ends first, as one step, and only then is there a step to take back.
    if (stroke.current) return;
    if (dropCorner()) {
      say({ kind: "dropped" });
      return;
    }
    paint(drawing.undo());
    syncUndo();
    if (focused.current) sayAt(live.current.cursor);
  }, [drawing, dropCorner, paint, say, sayAt, syncUndo]);

  // The whole drawing on mount (it may be one from before the window last closed), and Undo's state for the menu.
  useLayoutEffect(() => {
    paint(allRows());
    syncUndo();
  }, [paint, syncUndo]);

  // File's and Edit's items while the window is open. A corner still waiting when it closes is dropped, a stroke kept.
  useEffect(() => {
    useBitmap.setState({
      commands: {
        clear: () => {
          if (stroke.current) return;
          dropCorner();
          paint(drawing.clear());
          syncUndo();
        },
        save: () => void download(pngOf(drawing, surface.current)),
        copy: () => {
          toClipboard(pngOf(drawing, surface.current)).catch(() => say({ kind: "refused" }));
        },
        undo,
        focus: () => surface.current?.focus({ preventScroll: true }),
      },
    });
    return () => useBitmap.setState({ commands: null });
  }, [drawing, dropCorner, paint, say, syncUndo, undo]);
  useEffect(
    () => () => {
      if (corner.current) {
        corner.current = null;
        drawing.cancel();
      } else if (drawing.drawing) drawing.commit();
      stroke.current = null;
    },
    [drawing],
  );

  // On mount, and on a second open of this window (the store counts it in `entered`): the surface takes the focus, so the keys draw at
  // once. A first mount takes it only if this is still the window in front, as the code arrives a moment after the window opens.
  const entered = useWindows((state) => (state.entered?.id === windowId ? state.entered.n : 0));
  const mounted = useRef(false);
  useEffect(() => {
    const first = !mounted.current && selectActive(useWindows.getState()) === windowId;
    mounted.current = true;
    if ((first || entered > 0) && surface.current && document.activeElement !== surface.current) surface.current.focus({ preventScroll: true });
  }, [entered, windowId]);

  const pickTool = (next: Tool) => {
    dropCorner();
    live.current.tool = next;
    setToolState(next);
    say({ kind: "tools", tool: next, pattern: live.current.pattern });
  };
  const pickPattern = (next: Pattern) => {
    live.current.pattern = next;
    setPatternState(next);
    // A shape waiting for its second corner takes the new pattern at once.
    if (corner.current && isShape(live.current.tool)) paint(drawing.preview(live.current.tool, corner.current, live.current.cursor, next));
    say({ kind: "tools", tool: live.current.tool, pattern: next });
  };

  /** The bitmap's pixel under the pointer (off the bitmap when the pointer is: a stroke runs off the edge). */
  const pointOf = (event: PointerEvent<SVGSVGElement>): Point => {
    const box = event.currentTarget.getBoundingClientRect();
    return { x: Math.floor((event.clientX - box.left - FRAME) / scale), y: Math.floor((event.clientY - box.top - FRAME) / scale) };
  };

  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    if ((event.pointerType === "mouse" && event.button !== 0) || stroke.current) return;
    const point = pointOf(event);
    if (!onBitmap(point)) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    keys.current = false;
    dropCorner();
    live.current.cursor = point;
    setPlace(point);
    const now = live.current.tool;
    if (now === "fill") {
      paint(drawing.fill(point, live.current.pattern));
      syncUndo();
      return;
    }
    drawing.begin();
    stroke.current = { pointer: event.pointerId, tool: now, last: point, anchor: point };
    if (now === "pencil") paint(drawing.pencil(point, point, live.current.pattern));
    else if (now === "eraser") paint(drawing.erase(point, point));
    else paint(drawing.preview(now, point, point, live.current.pattern));
  };

  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const point = pointOf(event);
    if (onBitmap(point) && (point.x !== place.x || point.y !== place.y)) setPlace(point);
    const active = stroke.current;
    if (!active || active.pointer !== event.pointerId) return;
    if (active.tool === "pencil") paint(drawing.pencil(active.last, point, live.current.pattern));
    else if (active.tool === "eraser") paint(drawing.erase(active.last, point));
    else if (isShape(active.tool)) paint(drawing.preview(active.tool, active.anchor, point, live.current.pattern));
    active.last = point;
  };

  const endStroke = (event: PointerEvent<SVGSVGElement>) => {
    const active = stroke.current;
    if (!active || active.pointer !== event.pointerId) return;
    stroke.current = null;
    drawing.commit();
    live.current.cursor = clampPoint(active.last);
    syncUndo();
    paintCursor();
  };

  const onKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey || stroke.current) return;
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    const cursor = live.current.cursor;
    if (move) {
      event.preventDefault();
      keys.current = true;
      const step = event.shiftKey ? 8 : 1;
      const next = clampPoint({ x: cursor.x + move[0]! * step, y: cursor.y + move[1]! * step });
      live.current.cursor = next;
      setPlace(next);
      if (corner.current && isShape(live.current.tool)) paint(drawing.preview(live.current.tool, corner.current, next, live.current.pattern));
      else paintCursor();
      sayAt(next, false);
      return;
    }
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      keys.current = true;
      if (event.repeat) return;
      const now = live.current.tool;
      if (now === "fill") paint(drawing.fill(cursor, live.current.pattern));
      else if (now === "pencil" || now === "eraser") {
        drawing.begin();
        paint(now === "pencil" ? drawing.pencil(cursor, cursor, live.current.pattern) : drawing.erase(cursor, cursor));
        drawing.commit();
      } else if (!corner.current) {
        drawing.begin();
        corner.current = cursor;
        paint(drawing.preview(now, cursor, cursor, live.current.pattern));
        say({ kind: "corner", x: cursor.x, y: cursor.y });
        return;
      } else {
        paint(drawing.preview(now, corner.current, cursor, live.current.pattern));
        corner.current = null;
        drawing.commit();
        paintCursor();
      }
      syncUndo();
      sayAt(cursor);
      return;
    }
    if (event.key === "Escape" && corner.current) {
      // Esc drops a waiting corner; with none, it reaches the window's own handler and closes it.
      event.preventDefault();
      dropCorner();
      say({ kind: "dropped" });
    }
  };

  // Esc closes the window from anywhere in it (unless a corner took it); Ctrl+Z (⌘Z) undoes from anywhere in it.
  const onRootKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented) return;
    if (event.key === "Escape") {
      event.preventDefault();
      useWindows.getState().close(windowId);
    } else if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === "z") {
      event.preventDefault();
      undo();
    }
  };

  return (
    <div className="app-pane bitmap" onKeyDown={onRootKey}>
      <div className="app-info">
        <span>{`${t[tool]}, ${t[pattern]}`}</span>
        <span>{`x ${place.x}, y ${place.y}`}</span>
      </div>
      <div className="bitmap-body">
        <div className="bitmap-column">
          <div role="radiogroup" aria-label={t.tools} className="bitmap-tools" onKeyDown={(event) => arrows(event, TOOLS, tool, pickTool)}>
            {TOOLS.map((name) => (
              <button key={name} type="button" role="radio" aria-checked={name === tool} tabIndex={name === tool ? 0 : -1} className="app-button bitmap-tool" onClick={() => pickTool(name)}>
                {t[name]}
              </button>
            ))}
          </div>
          <div role="radiogroup" aria-label={t.patterns} className="bitmap-patterns" onKeyDown={(event) => arrows(event, PATTERNS, pattern, pickPattern)}>
            {PATTERNS.map((name) => (
              <button key={name} type="button" role="radio" aria-checked={name === pattern} aria-label={t[name]} tabIndex={name === pattern ? 0 : -1} className="bitmap-swatch" onClick={() => pickPattern(name)}>
                <Swatch pattern={name} />
              </button>
            ))}
          </div>
        </div>
        <Surface
          surfaceRef={surface}
          cursorRef={cursorBox}
          scale={scale}
          label={t.drawing}
          describedBy={statusId}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerEnd={endStroke}
          onKeyDown={onKeyDown}
          onFocus={(event) => {
            focused.current = true;
            // Focused by the keys (Tab, or the window opened from them), the cursor shows at once; by a click, at the first key.
            if (event.currentTarget.matches(":focus-visible")) keys.current = true;
            paintCursor();
          }}
          onBlur={() => {
            focused.current = false;
            paintCursor();
          }}
        />
      </div>
      <div id={statusId} role="status" className="sr-only">
        <span key={status.turn}>{words(status.said ?? firstSaid ?? null, t)}</span>
      </div>
    </div>
  );
}

type SurfaceProps = {
  surfaceRef: RefObject<SVGSVGElement | null>;
  cursorRef: RefObject<SVGRectElement | null>;
  scale: number;
  label: string;
  describedBy: string;
  onPointerDown: (event: PointerEvent<SVGSVGElement>) => void;
  onPointerMove: (event: PointerEvent<SVGSVGElement>) => void;
  onPointerEnd: (event: PointerEvent<SVGSVGElement>) => void;
  onKeyDown: (event: KeyboardEvent<SVGSVGElement>) => void;
  onFocus: (event: FocusEvent<SVGSVGElement>) => void;
  onBlur: () => void;
};

/**
 * The surface: an SVG of the bitmap's size at a whole scale, a path for each of its 96 rows (their `d` set by the window, never by
 * React, so a redraw touches only the rows a tool changed) and the cursor's pixel over them. An `application`, so a screen reader in
 * browse mode hands it the arrows, Space and Enter; its status is its description.
 */
function Surface({ surfaceRef, cursorRef, scale, label, describedBy, onPointerDown, onPointerMove, onPointerEnd, onKeyDown, onFocus, onBlur }: SurfaceProps) {
  return (
    <svg
      ref={surfaceRef}
      className="bitmap-surface"
      width={WIDTH * scale}
      height={HEIGHT * scale}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      shapeRendering="crispEdges"
      role="application"
      aria-label={label}
      aria-describedby={describedBy}
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onLostPointerCapture={onPointerEnd}
      onKeyDown={onKeyDown}
      onFocus={onFocus}
      onBlur={onBlur}
    >
      {ROWS.map((y) => (
        <path key={y} className="bitmap-row" />
      ))}
      <rect ref={cursorRef} className="bitmap-cursor" width="1" height="1" visibility="hidden" />
    </svg>
  );
}
