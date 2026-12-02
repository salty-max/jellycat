import { describe, expect, it } from "vitest";
import { cellAt, cellOrigin, defaultColumns, defaultLayout, dropCell, gridOf, ICON_CELL, layoutFor, readingOrder, stepCell } from "./icon-grid";

const IDS = ["hd", "projects", "readme", "terminal", "lab", "contact", "trash"];
// The desktop's eight, as Sectors makes them; BEFORE is what a visitor who moved their icons before it shipped has saved.
const EIGHT = ["hd", "projects", "readme", "terminal", "lab", "contact", "sectors", "trash"];
const BEFORE = IDS;

describe("the icon grid", () => {
  it("holds 128x112 cells from the desktop's top-right corner: six rows at 1280x720, seven at 1440x900, four at 768x520", () => {
    expect(ICON_CELL).toEqual({ w: 128, h: 112 });
    expect(gridOf({ w: 1280, h: 674 })).toEqual({ cols: 10, rows: 6 });
    expect(gridOf({ w: 1440, h: 854 })).toEqual({ cols: 11, rows: 7 });
    expect(gridOf({ w: 768, h: 474 })).toEqual({ cols: 6, rows: 4 });
    expect(cellOrigin({ col: 0, row: 0 }, { w: 1280, h: 754 })).toEqual({ x: 1152, y: 0 });
    expect(cellOrigin({ col: 2, row: 3 }, { w: 1280, h: 754 })).toEqual({ x: 896, y: 336 });
  });

  it("finds the cell under a point, the nearest one inside the grid when the point is outside", () => {
    const desk = { w: 1280, h: 754 };
    expect(cellAt({ x: 1200, y: 50 }, desk)).toEqual({ col: 0, row: 0 });
    expect(cellAt({ x: 1100, y: 300 }, desk)).toEqual({ col: 1, row: 2 });
    expect(cellAt({ x: 5000, y: -40 }, desk)).toEqual({ col: 0, row: 0 });
    expect(cellAt({ x: -40, y: 5000 }, desk)).toEqual({ col: 9, row: 5 });
  });
});

describe("the default layout", () => {
  it("is one column on the right, Trash at its foot, where the rows hold them all", () => {
    const layout = defaultLayout(IDS, { cols: 6, rows: 8 });
    expect(IDS.map((id) => layout[id])).toEqual([0, 1, 2, 3, 4, 5].map((row) => ({ col: 0, row })).concat({ col: 0, row: 7 }));
  });

  it("goes on down the next column to the left where they don't, Trash still at the rightmost column's foot", () => {
    const layout = defaultLayout(IDS, { cols: 6, rows: 4 });
    expect(layout).toEqual({
      hd: { col: 0, row: 0 },
      projects: { col: 0, row: 1 },
      readme: { col: 0, row: 2 },
      terminal: { col: 1, row: 0 },
      lab: { col: 1, row: 1 },
      contact: { col: 1, row: 2 },
      trash: { col: 0, row: 3 },
    });
  });
});

it("counts the columns the default layout takes: one where the rows hold all eight, two where they don't", () => {
  expect(defaultColumns(8, { cols: 6, rows: 9 })).toBe(1);
  expect(defaultColumns(8, { cols: 6, rows: 8 })).toBe(1);
  expect(defaultColumns(8, { cols: 6, rows: 7 })).toBe(2);
  expect(defaultColumns(8, { cols: 10, rows: 6 })).toBe(2);
  expect(defaultColumns(8, { cols: 6, rows: 4 })).toBe(2);
});

describe("a saved layout", () => {
  const grid = { cols: 10, rows: 6 };
  const saved: Record<string, { col: number; row: number }> = { ...defaultLayout(EIGHT, grid), lab: { col: 5, row: 2 } };

  it("is drawn where every icon's cell is on this desktop", () => {
    expect(layoutFor(saved, EIGHT, grid)).toEqual(saved);
  });

  it("gives way to the default layout on a desktop too small for one of its cells", () => {
    expect(layoutFor(saved, EIGHT, { cols: 5, rows: 6 })).toEqual(defaultLayout(EIGHT, { cols: 5, rows: 6 }));
    expect(layoutFor(null, EIGHT, grid)).toEqual(defaultLayout(EIGHT, grid));
  });

  describe("from before the eighth icon", () => {
    const before = (layout: Record<string, { col: number; row: number }>) => Object.fromEntries(BEFORE.map((id) => [id, layout[id]]));

    it("keeps every saved cell and puts the new icon on its default cell when that one is free", () => {
      // The seven as the desktop drew them with seven: Trash at the foot of the right column, the rest from the top, in two columns.
      const seven = defaultLayout(BEFORE, grid);
      const layout = layoutFor(seven, EIGHT, grid);
      for (const id of BEFORE) expect(layout[id]).toEqual(seven[id]);
      expect(new Set(EIGHT.map((id) => `${layout[id].col},${layout[id].row}`)).size).toBe(EIGHT.length);
      expect(layout.sectors).toEqual(defaultLayout(EIGHT, grid).sectors);
    });

    it("puts it on the free cell nearest its default one when a visitor has an icon there", () => {
      const fallback = defaultLayout(EIGHT, grid).sectors;
      const moved: Record<string, { col: number; row: number }> = { ...before(saved), lab: fallback };
      const layout = layoutFor(moved, EIGHT, grid);
      expect(layout.lab).toEqual(fallback);
      expect(layout.sectors).toEqual(dropCell("sectors", fallback, layout, grid));
      expect(layout.sectors).not.toEqual(fallback);
      for (const id of BEFORE) expect(layout[id]).toEqual(moved[id]);
    });

    it("keeps nothing a desktop too small for a saved cell can't show, and leaves the save as it is", () => {
      const copy = JSON.stringify(before(saved));
      expect(layoutFor(before(saved), EIGHT, { cols: 5, rows: 6 })).toEqual(defaultLayout(EIGHT, { cols: 5, rows: 6 }));
      expect(JSON.stringify(before(saved))).toBe(copy);
    });

    it("takes the one free cell left on a grid of exactly eight", () => {
      const tiny = { cols: 2, rows: 4 };
      const full = defaultLayout(EIGHT, tiny);
      expect(layoutFor(before(full), EIGHT, tiny)).toEqual(full);
    });
  });
});

describe("a drop", () => {
  const grid = { cols: 10, rows: 6 };
  const layout = defaultLayout(IDS, grid);

  it("lands on the cell under it when that cell is free, or is the icon's own", () => {
    expect(dropCell("lab", { col: 4, row: 4 }, layout, grid)).toEqual({ col: 4, row: 4 });
    expect(dropCell("lab", layout.lab, layout, grid)).toEqual(layout.lab);
  });

  it("on a taken cell, goes to the nearest free one, its own cell counting as free", () => {
    // Lab dropped on Readme (0,2): the nearest free cell is the one across (1,2), nearer than its own (0,4).
    expect(dropCell("lab", { col: 0, row: 2 }, layout, grid)).toEqual({ col: 1, row: 2 });
    // Projects dropped on Readme, just under its own cell: its own cell is the nearest, so it stays.
    expect(dropCell("projects", { col: 0, row: 2 }, layout, grid)).toEqual({ col: 0, row: 1 });
    // On Jelly HD, with Contact beside it (1,0) and Projects under it: the cell across Projects' (1,1).
    expect(dropCell("lab", { col: 0, row: 0 }, layout, grid)).toEqual({ col: 1, row: 1 });
  });

  it("finds the free cell across the grid, never one off it", () => {
    const full = { cols: 2, rows: 4 };
    const crowded = defaultLayout(IDS, full);
    // Seven icons on eight cells: the one free cell is the only place left.
    const free = dropCell("hd", crowded.trash, crowded, full);
    expect(free).toEqual({ col: 1, row: 3 });
  });
});

describe("the keyboard's move", () => {
  const grid = { cols: 10, rows: 6 };
  const layout = defaultLayout(IDS, grid);

  it("steps a cell, over the taken ones, and stops at the grid's edge", () => {
    expect(stepCell("lab", "left", layout, grid)).toEqual({ col: 1, row: 4 });
    // Down from Jelly HD, every cell to the column's foot is taken: none left.
    expect(stepCell("hd", "down", layout, grid)).toBeNull();
    expect(stepCell("hd", "right", layout, grid)).toBeNull();
    expect(stepCell("hd", "up", layout, grid)).toBeNull();
    // Contact, the second column's first, goes on left; Lab, left of an empty cell, steps into it.
    expect(stepCell("contact", "left", layout, grid)).toEqual({ col: 2, row: 0 });
    expect(stepCell("contact", "right", layout, grid)).toBeNull();
  });
});

it("reads the icons column by column from the right, each from the top", () => {
  const grid = { cols: 6, rows: 4 };
  expect(readingOrder(IDS, defaultLayout(IDS, grid))).toEqual(["hd", "projects", "readme", "trash", "terminal", "lab", "contact"]);
});
