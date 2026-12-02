// A frame of Sectors drawn from a layout, for the stories and the view's tests: the program's drawing (app/game/sectors.gr `draw`) done
// by hand, so a window's states can be shown with no module and no fetch. Nothing in the app imports it.
import { Attr, DIRECTIONS, SCREEN_COLS, SCREEN_ROWS, type Frame } from "../../game/device";

export type Sample = {
  /** From 0, and how many disks there are. */
  disk?: number;
  disks?: number;
  width: number;
  height: number;
  /** Bad sectors, `[col, row]`. */
  bad: readonly [number, number][];
  /** Where the stroke starts, and the moves made from it, as the solutions write them (U D L R). */
  start: readonly [number, number];
  moves?: string;
};

const STEP: Record<string, [number, number]> = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };

export function sampleFrame({ disk = 2, disks = 12, width, height, bad, start, moves = "" }: Sample): Frame {
  const path: [number, number][] = [[...start]];
  for (const letter of moves) {
    const [c, r] = path.at(-1)!;
    path.push([c + STEP[letter]![0], r + STEP[letter]![1]]);
  }
  const isBad = (c: number, r: number) => bad.some(([bc, br]) => bc === c && br === r);
  const written = (c: number, r: number) => path.some(([pc, pr]) => pc === c && pr === r);
  const [hc, hr] = path.at(-1)!;
  const left = Math.floor((SCREEN_COLS - (width * 4 - 1)) / 2);
  const top = Math.floor((SCREEN_ROWS - (height * 2 - 1)) / 2);
  const chars = Array.from({ length: SCREEN_ROWS }, () => Array.from({ length: SCREEN_COLS }, () => " "));
  const attrs = new Uint8Array(SCREEN_COLS * SCREEN_ROWS);
  const put = (x: number, y: number, text: string, attr: number) =>
    [...text].forEach((ch, i) => {
      chars[y]![x + i] = ch;
      attrs[y * SCREEN_COLS + x + i] = attr;
    });
  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      const x = left + c * 4;
      const y = top + r * 2;
      if (isBad(c, r)) put(x, y, "###", Attr.dim);
      else if (c === hc && r === hr) put(x, y, "[@]", 0);
      else if (written(c, r)) put(x, y, "   ", Attr.inverse);
      else put(x, y, "[ ]", 0);
    }
  }
  path.slice(1).forEach(([c, r], i) => {
    const [pc, pr] = path[i]!;
    if (pr === r) put(left + Math.min(c, pc) * 4 + 3, top + r * 2, " ", Attr.inverse);
    else put(left + pc * 4 + 1, top + Math.min(r, pr) * 2 + 1, " ", Attr.inverse);
  });
  const free = DIRECTIONS.filter((direction) => {
    const [dc, dr] = STEP[{ up: "U", down: "D", left: "L", right: "R" }[direction]]!;
    const c = hc + dc;
    const r = hr + dr;
    return c >= 0 && r >= 0 && c < width && r < height && !isBad(c, r) && !written(c, r);
  });
  const total = width * height - bad.length;
  return {
    rows: chars.map((row) => row.join("")),
    attrs,
    state: { disk, disks, written: path.length, total, done: path.length === total, row: hr, col: hc, free, width, height, left, top },
    cue: null,
  };
}

/** Disk 3 as the program lays it out (6x4, a bad sector at each of two corners of the middle), with some moves made. */
export const DISK_3: Omit<Sample, "moves"> = { width: 6, height: 4, bad: [[0, 0], [3, 2]], start: [1, 2] };
/** The stored stroke that writes it (app/game/solutions.ts). */
export const DISK_3_SOLUTION = "DLUURURDDDRRUULURRDDD";
