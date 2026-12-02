// Bitmap's drawing (docs/phase-3.md §5, docs/design.md Bitmap): a 128 by 96 bitmap of one bit a pixel, 1 ink and 0 paper, the six
// patterns, the five tools and Undo. Pure: no DOM, no React. Each tool says which rows it touched, so the surface redraws those alone.

export const WIDTH = 128;
export const HEIGHT = 96;
/** How many steps Undo goes back: a stroke, a line, a box, a fill or New is one. */
export const UNDO_DEPTH = 20;

/** A point on the bitmap, in its own pixels; a point off it is allowed (a line runs off the edge, and only what is on it is drawn). */
export type Point = { x: number; y: number };

/** The patterns, in the order the window shows them (two columns, left to right). */
export const PATTERNS = ["ink", "paper", "checks", "dots", "diagonal", "stripes"] as const;
export type Pattern = (typeof PATTERNS)[number];

/**
 * What each pattern lays at a pixel, from the pixel's own place: a stroke in Checks lines up with a fill in Checks, wherever each was
 * laid. Ours, drawn for this app (mockups/phase-3-src/build-mockup.mts draws the same six).
 */
export const PATTERN: Record<Pattern, (x: number, y: number) => 0 | 1> = {
  ink: () => 1,
  paper: () => 0,
  checks: (x, y) => ((x + y) % 2 === 0 ? 1 : 0),
  dots: (x, y) => (x % 2 === 0 && y % 2 === 0 ? 1 : 0),
  diagonal: (x, y) => ((x + y) % 4 === 0 ? 1 : 0),
  stripes: (_x, y) => (y % 4 === 0 ? 1 : 0),
};

/** The tools, in the window's order. */
export const TOOLS = ["pencil", "eraser", "line", "box", "fill"] as const;
export type Tool = (typeof TOOLS)[number];
/** The tools that draw between two corners: the first is set, then the shape follows to the second. */
export const isShape = (tool: Tool): tool is "line" | "box" => tool === "line" || tool === "box";

/** The eraser's square: 4 by 4 pixels, the point the pixel right and down of its middle. */
export const ERASER = 4;

const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < WIDTH && y < HEIGHT;

/** The pixels of a line from `a` to `b`, Bresenham's, the same whichever end it starts from. */
export function linePoints(a: Point, b: Point): Point[] {
  // Drawn from the upper end (the left one on a level line), so a line laid back to front is the same pixels.
  const [from, to] = a.y < b.y || (a.y === b.y && a.x <= b.x) ? [a, b] : [b, a];
  const points: Point[] = [];
  let { x, y } = from;
  const dx = Math.abs(to.x - x);
  const dy = -Math.abs(to.y - y);
  const sx = x < to.x ? 1 : -1;
  const sy = y < to.y ? 1 : -1;
  let error = dx + dy;
  for (;;) {
    points.push({ x, y });
    if (x === to.x && y === to.y) return points;
    const twice = 2 * error;
    if (twice >= dy) {
      error += dy;
      x += sx;
    }
    if (twice <= dx) {
      error += dx;
      y += sy;
    }
  }
}

/** The pixels of a box's outline between two corners, each once. */
export function boxPoints(a: Point, b: Point): Point[] {
  const left = Math.min(a.x, b.x);
  const right = Math.max(a.x, b.x);
  const top = Math.min(a.y, b.y);
  const bottom = Math.max(a.y, b.y);
  const points: Point[] = [];
  for (let x = left; x <= right; x++) {
    points.push({ x, y: top });
    if (bottom !== top) points.push({ x, y: bottom });
  }
  for (let y = top + 1; y < bottom; y++) {
    points.push({ x: left, y });
    if (right !== left) points.push({ x: right, y });
  }
  return points;
}

/** Rows touched by a change, each once, from the top. */
export type Rows = number[];

/**
 * A drawing: its bits, the steps Undo can take back, and the step being drawn (a stroke while the pointer is down, a line or a box
 * while its first corner waits). A step begins, draws, then is kept (`commit`) or dropped (`cancel`); a step that changed nothing is not
 * one Undo counts.
 */
export class Drawing {
  readonly bits = new Uint8Array(WIDTH * HEIGHT);
  private readonly history: Uint8Array[] = [];
  /** The bits as they were when the step being drawn began, or null between steps. */
  private base: Uint8Array | null = null;
  /** The rows a shape's preview drew last, put back from `base` before the next. */
  private shown: Rows = [];
  private touched = new Uint8Array(HEIGHT);

  /** Whether Undo has a step to take back. */
  get canUndo(): boolean {
    return this.history.length > 0;
  }

  /** Whether a step is being drawn. */
  get drawing(): boolean {
    return this.base !== null;
  }

  /** The pixel at a point: 1 ink, 0 paper (and paper off the bitmap). */
  at(x: number, y: number): 0 | 1 {
    return inside(x, y) && this.bits[y * WIDTH + x] ? 1 : 0;
  }

  /** The drawing as it stands, the step being drawn left out (a corner's preview, a stroke under way): what Save and Copy take. */
  get picture(): Uint8Array {
    return this.base ?? this.bits;
  }

  /** The pixel at a point as it was before the step being drawn: what is in the drawing, a shape's preview left out. */
  kept(x: number, y: number): 0 | 1 {
    const bits = this.base ?? this.bits;
    return inside(x, y) && bits[y * WIDTH + x] ? 1 : 0;
  }

  /** Starts a step. One already begun is kept first. */
  begin(): void {
    if (this.base) this.commit();
    this.base = this.bits.slice();
    this.shown = [];
  }

  /** The pencil from one sample to the next: the pattern at every pixel of the line between them. */
  pencil(from: Point, to: Point, pattern: Pattern): Rows {
    const lay = PATTERN[pattern];
    for (const { x, y } of linePoints(from, to)) this.set(x, y, lay(x, y));
    return this.flush();
  }

  /** The eraser from one sample to the next: its square of paper at every pixel of the line between them. */
  erase(from: Point, to: Point): Rows {
    for (const point of linePoints(from, to)) {
      for (let y = point.y - ERASER / 2; y < point.y + ERASER / 2; y++) for (let x = point.x - ERASER / 2; x < point.x + ERASER / 2; x++) this.set(x, y, 0);
    }
    return this.flush();
  }

  /** A line's or a box's preview from its first corner to `to`, in place of the last one: the rows to redraw, the last's included. */
  preview(shape: "line" | "box", from: Point, to: Point, pattern: Pattern): Rows {
    const base = this.base;
    if (!base) return [];
    for (const y of this.shown) {
      this.bits.set(base.subarray(y * WIDTH, (y + 1) * WIDTH), y * WIDTH);
      this.touched[y] = 1;
    }
    const lay = PATTERN[pattern];
    const drawn = new Uint8Array(HEIGHT);
    for (const { x, y } of shape === "line" ? linePoints(from, to) : boxPoints(from, to)) {
      if (!inside(x, y)) continue;
      this.set(x, y, lay(x, y));
      drawn[y] = 1;
    }
    this.shown = [];
    for (let y = 0; y < HEIGHT; y++) if (drawn[y]) this.shown.push(y);
    return this.flush();
  }

  /**
   * Fill: the paper 4-connected to the point, filled with the pattern, as one step. A point on ink (or off the bitmap) fills nothing.
   * The region is found first and the pattern laid on it after, so the paper the pattern leaves doesn't spread the fill.
   */
  fill(point: Point, pattern: Pattern): Rows {
    if (!inside(point.x, point.y) || this.at(point.x, point.y)) return [];
    this.begin();
    const region = new Uint8Array(WIDTH * HEIGHT);
    const stack = new Int32Array(WIDTH * HEIGHT);
    let top = 0;
    stack[top++] = point.y * WIDTH + point.x;
    region[point.y * WIDTH + point.x] = 1;
    while (top > 0) {
      const index = stack[--top]!;
      const x = index % WIDTH;
      const y = (index - x) / WIDTH;
      const next = [x > 0 ? index - 1 : -1, x < WIDTH - 1 ? index + 1 : -1, y > 0 ? index - WIDTH : -1, y < HEIGHT - 1 ? index + WIDTH : -1];
      for (const n of next) {
        if (n < 0 || region[n] || this.bits[n]) continue;
        region[n] = 1;
        stack[top++] = n;
      }
    }
    const lay = PATTERN[pattern];
    for (let index = 0; index < region.length; index++) {
      if (!region[index]) continue;
      const x = index % WIDTH;
      const y = (index - x) / WIDTH;
      this.set(x, y, lay(x, y));
    }
    this.commit();
    return this.flush();
  }

  /** New: the whole drawing to paper, as one step (Undo brings it back). */
  clear(): Rows {
    this.begin();
    this.bits.fill(0);
    this.commit();
    return allRows();
  }

  /** Keeps the step being drawn: Undo can take it back, if it changed anything. */
  commit(): void {
    const base = this.base;
    this.base = null;
    this.shown = [];
    if (!base || same(base, this.bits)) return;
    this.history.push(base);
    if (this.history.length > UNDO_DEPTH) this.history.shift();
  }

  /** Drops the step being drawn: the bits as they were when it began. The rows to redraw. */
  cancel(): Rows {
    const base = this.base;
    if (!base) return [];
    const rows = changedRows(base, this.bits);
    this.bits.set(base);
    this.base = null;
    this.shown = [];
    return rows;
  }

  /** Takes the last step back (a step being drawn is dropped first). The rows to redraw. */
  undo(): Rows {
    const dropped = this.cancel();
    const last = this.history.pop();
    if (!last) return dropped;
    const rows = changedRows(last, this.bits);
    this.bits.set(last);
    return [...new Set([...dropped, ...rows])].sort((a, b) => a - b);
  }

  private set(x: number, y: number, value: 0 | 1): void {
    if (!inside(x, y)) return;
    this.bits[y * WIDTH + x] = value;
    this.touched[y] = 1;
  }

  /** The rows touched since the last flush, from the top, and the count started again. */
  private flush(): Rows {
    const rows: Rows = [];
    for (let y = 0; y < HEIGHT; y++) if (this.touched[y]) rows.push(y);
    this.touched.fill(0);
    return rows;
  }
}

/** Every row, from the top. */
export const allRows = (): Rows => Array.from({ length: HEIGHT }, (_, y) => y);

function same(a: Uint8Array, b: Uint8Array): boolean {
  for (let index = 0; index < a.length; index++) if (a[index] !== b[index]) return false;
  return true;
}

function changedRows(a: Uint8Array, b: Uint8Array): Rows {
  const rows: Rows = [];
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      if (a[y * WIDTH + x] !== b[y * WIDTH + x]) {
        rows.push(y);
        break;
      }
    }
  }
  return rows;
}

/** A row's ink as runs, for its SVG path: `M x y h n v1 h -n z` for each run, nothing for a row of paper. */
export function rowPath(bits: Uint8Array, y: number): string {
  let d = "";
  let x = 0;
  const row = y * WIDTH;
  while (x < WIDTH) {
    if (!bits[row + x]) {
      x++;
      continue;
    }
    const start = x;
    while (x < WIDTH && bits[row + x]) x++;
    d += `M${start} ${y}h${x - start}v1h${start - x}z`;
  }
  return d;
}
