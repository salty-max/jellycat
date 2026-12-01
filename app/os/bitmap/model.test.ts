// @vitest-environment node
import { describe, expect, test } from "vitest";
import { boxPoints, Drawing, HEIGHT, linePoints, PATTERN, PATTERNS, rowPath, UNDO_DEPTH, WIDTH, type Point } from "./model";

// Bitmap's model: each tool on the bitmap, the patterns' anchoring, Undo's depth and New, and the rows each change reports.

/** The ink of a drawing as "x,y" strings, for comparing sets of pixels. */
const inked = (drawing: Drawing) => {
  const out: string[] = [];
  for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) if (drawing.at(x, y)) out.push(`${x},${y}`);
  return out;
};
const key = ({ x, y }: Point) => `${x},${y}`;

describe("a line", () => {
  test("starts and ends on its ends, and steps one pixel at a time, a pixel for each step along its longer side", () => {
    for (const [a, b] of [
      [{ x: 3, y: 4 }, { x: 40, y: 17 }],
      [{ x: 40, y: 17 }, { x: 3, y: 4 }],
      [{ x: 10, y: 60 }, { x: 13, y: 2 }],
      [{ x: 13, y: 2 }, { x: 10, y: 60 }],
      [{ x: 0, y: 0 }, { x: 127, y: 95 }],
      [{ x: 9, y: 9 }, { x: 9, y: 9 }],
    ] as [Point, Point][]) {
      const points = linePoints(a, b);
      expect(points.map(key)).toContain(key(a));
      expect(points.map(key)).toContain(key(b));
      expect(points).toHaveLength(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) + 1);
      for (let index = 1; index < points.length; index++) {
        const step = { x: Math.abs(points[index]!.x - points[index - 1]!.x), y: Math.abs(points[index]!.y - points[index - 1]!.y) };
        expect(Math.max(step.x, step.y)).toBe(1);
      }
    }
  });

  test("is the same pixels whichever end it was laid from", () => {
    const a = { x: 6, y: 90 };
    const b = { x: 122, y: 56 };
    expect(linePoints(a, b).map(key).sort()).toEqual(linePoints(b, a).map(key).sort());
    const level = linePoints({ x: 50, y: 5 }, { x: 20, y: 5 });
    expect(level.map((point) => point.x)).toEqual(Array.from({ length: 31 }, (_, index) => 20 + index));
  });

  test("drawn as a step, keeps what is off the bitmap off it", () => {
    const drawing = new Drawing();
    drawing.begin();
    const rows = drawing.preview("line", { x: -10, y: 5 }, { x: 10, y: 5 }, "ink");
    drawing.commit();
    expect(rows).toEqual([5]);
    expect(inked(drawing)).toEqual(Array.from({ length: 11 }, (_, x) => `${x},5`));
  });
});

describe("a box", () => {
  test("is its outline between two corners, each pixel once, in either order", () => {
    const points = boxPoints({ x: 10, y: 20 }, { x: 4, y: 12 });
    const keys = points.map(key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys).toHaveLength(2 * 7 + 2 * 7);
    for (const corner of ["4,12", "10,12", "4,20", "10,20"]) expect(keys).toContain(corner);
    expect(keys).not.toContain("7,16");
    expect(boxPoints({ x: 4, y: 12 }, { x: 10, y: 20 }).map(key).sort()).toEqual([...keys].sort());
  });

  test("of one pixel, or one row, is that pixel or that line", () => {
    expect(boxPoints({ x: 3, y: 3 }, { x: 3, y: 3 })).toEqual([{ x: 3, y: 3 }]);
    expect(boxPoints({ x: 3, y: 3 }, { x: 6, y: 3 }).map(key)).toEqual(["3,3", "4,3", "5,3", "6,3"]);
  });

  test("previewed while its second corner moves, leaves only the last outline, and its rows to redraw include the last's", () => {
    const drawing = new Drawing();
    drawing.begin();
    drawing.preview("box", { x: 2, y: 2 }, { x: 20, y: 30 }, "ink");
    const rows = drawing.preview("box", { x: 2, y: 2 }, { x: 8, y: 6 }, "ink");
    expect(rows).toEqual(Array.from({ length: 29 }, (_, index) => index + 2));
    drawing.commit();
    expect(inked(drawing).sort()).toEqual(boxPoints({ x: 2, y: 2 }, { x: 8, y: 6 }).map(key).sort());
  });
});

describe("fill", () => {
  test("fills the paper inside ink, up to the ink and no further", () => {
    const drawing = new Drawing();
    drawing.begin();
    drawing.preview("box", { x: 10, y: 10 }, { x: 20, y: 15 }, "ink");
    drawing.commit();
    const rows = drawing.fill({ x: 15, y: 12 }, "ink");
    expect(rows).toEqual([11, 12, 13, 14]);
    for (let y = 10; y <= 15; y++) for (let x = 10; x <= 20; x++) expect(drawing.at(x, y)).toBe(1);
    expect(drawing.at(9, 12)).toBe(0);
    expect(drawing.at(21, 12)).toBe(0);
    expect(inked(drawing)).toHaveLength(11 * 6);
  });

  test("runs to the edges, and around a gap", () => {
    const drawing = new Drawing();
    drawing.begin();
    drawing.preview("line", { x: 0, y: 40 }, { x: 126, y: 40 }, "ink");
    drawing.commit();
    drawing.fill({ x: 5, y: 5 }, "ink");
    // The line stops a pixel short of the right edge: the fill goes round it and takes the whole bitmap.
    expect(inked(drawing)).toHaveLength(WIDTH * HEIGHT);
  });

  test("is 4-connected: ink touching at corners only still holds it", () => {
    const drawing = new Drawing();
    drawing.begin();
    // A diamond of ink, its sides touching at the corners only.
    for (const [a, b] of [
      [{ x: 10, y: 0 }, { x: 0, y: 10 }],
      [{ x: 0, y: 10 }, { x: 10, y: 20 }],
      [{ x: 10, y: 20 }, { x: 20, y: 10 }],
      [{ x: 20, y: 10 }, { x: 10, y: 0 }],
    ] as [Point, Point][])
      drawing.pencil(a, b, "ink");
    drawing.commit();
    drawing.fill({ x: 10, y: 10 }, "ink");
    expect(drawing.at(3, 3)).toBe(0);
    expect(drawing.at(10, 10)).toBe(1);
    expect(drawing.at(40, 40)).toBe(0);
  });

  test("on ink, or off the bitmap, fills nothing and is no step", () => {
    const drawing = new Drawing();
    drawing.begin();
    drawing.pencil({ x: 4, y: 4 }, { x: 4, y: 4 }, "ink");
    drawing.commit();
    expect(drawing.fill({ x: 4, y: 4 }, "checks")).toEqual([]);
    expect(drawing.fill({ x: -1, y: 4 }, "checks")).toEqual([]);
    drawing.undo();
    expect(drawing.canUndo).toBe(false);
  });

  test("lays the pattern on the region found first: the paper it leaves doesn't spread it", () => {
    const drawing = new Drawing();
    drawing.fill({ x: 0, y: 0 }, "checks");
    for (const [x, y] of [
      [0, 0],
      [1, 0],
      [5, 9],
      [127, 95],
    ] as const)
      expect(drawing.at(x, y)).toBe(PATTERN.checks(x, y));
  });
});

describe("the patterns", () => {
  test("are a function of the pixel's own place, so two strokes in one pattern line up", () => {
    const drawing = new Drawing();
    drawing.begin();
    drawing.pencil({ x: 0, y: 10 }, { x: 60, y: 10 }, "diagonal");
    drawing.commit();
    drawing.begin();
    drawing.pencil({ x: 61, y: 10 }, { x: 127, y: 10 }, "diagonal");
    drawing.commit();
    for (let x = 0; x < WIDTH; x++) expect(drawing.at(x, 10)).toBe(PATTERN.diagonal(x, 10));
    // A fill in the same pattern lines up with a stroke.
    drawing.fill({ x: 0, y: 0 }, "diagonal");
    for (let x = 0; x < WIDTH; x++) expect(drawing.at(x, 3)).toBe(PATTERN.diagonal(x, 3));
  });

  test("are the six of the plan, as drawn", () => {
    expect(PATTERNS).toEqual(["ink", "paper", "checks", "dots", "diagonal", "stripes"]);
    const grid = (name: (typeof PATTERNS)[number]) => Array.from({ length: 4 }, (_, y) => Array.from({ length: 4 }, (_, x) => PATTERN[name](x, y)).join("")).join("/");
    expect(grid("ink")).toBe("1111/1111/1111/1111");
    expect(grid("paper")).toBe("0000/0000/0000/0000");
    expect(grid("checks")).toBe("1010/0101/1010/0101");
    expect(grid("dots")).toBe("1010/0000/1010/0000");
    expect(grid("diagonal")).toBe("1000/0001/0010/0100");
    expect(grid("stripes")).toBe("1111/0000/0000/0000");
  });
});

describe("the pencil and the eraser", () => {
  test("a fast stroke leaves no gaps: the pencil draws the line between two samples", () => {
    const drawing = new Drawing();
    drawing.begin();
    drawing.pencil({ x: 5, y: 5 }, { x: 5, y: 5 }, "ink");
    drawing.pencil({ x: 5, y: 5 }, { x: 30, y: 12 }, "ink");
    drawing.commit();
    expect(inked(drawing)).toHaveLength(26);
  });

  test("the eraser lays a 4 by 4 square of paper, the point right and down of its middle", () => {
    const drawing = new Drawing();
    drawing.fill({ x: 0, y: 0 }, "ink");
    drawing.begin();
    const rows = drawing.erase({ x: 50, y: 50 }, { x: 50, y: 50 });
    drawing.commit();
    expect(rows).toEqual([48, 49, 50, 51]);
    const paper: string[] = [];
    for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) if (!drawing.at(x, y)) paper.push(`${x},${y}`);
    expect(paper.sort()).toEqual(["48,48", "49,48", "50,48", "51,48", "48,49", "49,49", "50,49", "51,49", "48,50", "49,50", "50,50", "51,50", "48,51", "49,51", "50,51", "51,51"].sort());
  });

  test("the eraser's square is cut by the edges", () => {
    const drawing = new Drawing();
    drawing.fill({ x: 0, y: 0 }, "ink");
    drawing.begin();
    expect(drawing.erase({ x: 0, y: 0 }, { x: 0, y: 0 })).toEqual([0, 1]);
    drawing.erase({ x: 127, y: 95 }, { x: 127, y: 95 });
    drawing.commit();
    // At the top-left corner 2 by 2 of the square is on the bitmap, at the bottom-right 3 by 3.
    expect(WIDTH * HEIGHT - inked(drawing).length).toBe(4 + 9);
    expect(drawing.at(1, 1)).toBe(0);
    expect(drawing.at(2, 0)).toBe(1);
    expect(drawing.at(125, 93)).toBe(0);
    expect(drawing.at(124, 95)).toBe(1);
    expect(drawing.at(127, 92)).toBe(1);
  });
});

describe("Undo and New", () => {
  test("Undo takes back 20 steps, the oldest first forgotten", () => {
    const drawing = new Drawing();
    for (let step = 0; step < UNDO_DEPTH + 5; step++) {
      drawing.begin();
      drawing.pencil({ x: step, y: 0 }, { x: step, y: 0 }, "ink");
      drawing.commit();
    }
    for (let step = 0; step < UNDO_DEPTH; step++) {
      expect(drawing.canUndo).toBe(true);
      drawing.undo();
    }
    expect(drawing.canUndo).toBe(false);
    // The five oldest steps are past Undo's reach.
    expect(inked(drawing)).toEqual(["0,0", "1,0", "2,0", "3,0", "4,0"]);
  });

  test("a step that changed nothing is not one", () => {
    const drawing = new Drawing();
    drawing.begin();
    drawing.pencil({ x: 3, y: 3 }, { x: 9, y: 3 }, "paper");
    drawing.commit();
    drawing.clear();
    expect(drawing.canUndo).toBe(false);
  });

  test("New clears, and Undo brings the drawing back", () => {
    const drawing = new Drawing();
    drawing.fill({ x: 0, y: 0 }, "stripes");
    const before = inked(drawing);
    expect(drawing.clear()).toHaveLength(HEIGHT);
    expect(inked(drawing)).toEqual([]);
    expect(drawing.undo()).toEqual(Array.from({ length: 24 }, (_, index) => index * 4));
    expect(inked(drawing)).toEqual(before);
  });

  test("a step being drawn is dropped by cancel, and by Undo before it takes the last back", () => {
    const drawing = new Drawing();
    drawing.begin();
    drawing.pencil({ x: 1, y: 1 }, { x: 1, y: 1 }, "ink");
    drawing.commit();
    drawing.begin();
    drawing.preview("line", { x: 0, y: 10 }, { x: 50, y: 10 }, "ink");
    expect(drawing.drawing).toBe(true);
    expect(drawing.kept(20, 10)).toBe(0);
    expect(drawing.at(20, 10)).toBe(1);
    // Save and Copy take the picture, which leaves the step being drawn out.
    expect(drawing.picture[10 * WIDTH + 20]).toBe(0);
    expect(drawing.cancel()).toEqual([10]);
    expect(drawing.drawing).toBe(false);
    expect(inked(drawing)).toEqual(["1,1"]);
    drawing.begin();
    drawing.preview("box", { x: 0, y: 10 }, { x: 50, y: 20 }, "ink");
    drawing.undo();
    expect(inked(drawing)).toEqual([]);
  });
});

describe("a row's path", () => {
  test("is its ink as runs, nothing for paper", () => {
    const bits = new Uint8Array(WIDTH * HEIGHT);
    expect(rowPath(bits, 7)).toBe("");
    for (const x of [0, 1, 2, 10, 126, 127]) bits[7 * WIDTH + x] = 1;
    expect(rowPath(bits, 7)).toBe("M0 7h3v1h-3zM10 7h1v1h-1zM126 7h2v1h-2z");
    bits.fill(1, 3 * WIDTH, 4 * WIDTH);
    expect(rowPath(bits, 3)).toBe("M0 3h128v1h-128z");
  });
});
