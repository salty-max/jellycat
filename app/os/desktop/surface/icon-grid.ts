// The desktop's icon grid (docs/design.md Desktop): cells sized for the 72px icons and their labels, laid from the desktop's top-right
// corner (flush with its top and right edges), so a column is counted from the right edge and stays there when the window is resized. Icons snap to it when dropped, two
// never share a cell, and a visitor's layout is saved with the settings (app/core/settings.ts `icons`).
import type { IconCell, IconCells } from "../../../core/settings";
import { ICON_COLUMN, type Size } from "../windows/geometry";

/**
 * One cell: as wide as the icon column (a nine-letter label, 109px, 9px clear each side), and as tall as 10px, the tallest icon (17 rows
 * at 3px, 51px), 8px, the label's 30px line and 13px more, so a label stands 23px clear of the icon under it (desktop.css). Six rows fit
 * a 1280x720 screen's desktop, four the smallest (768x520).
 */
export const ICON_CELL: Size = { w: ICON_COLUMN, h: 112 };

export type Grid = { cols: number; rows: number };
export type Point = { x: number; y: number };
export type Direction = "up" | "down" | "left" | "right";

/** How many cells a desktop holds, across and down: one at least each way. */
export function gridOf(desk: Size): Grid {
  return {
    cols: Math.max(1, Math.floor(desk.w / ICON_CELL.w)),
    rows: Math.max(1, Math.floor(desk.h / ICON_CELL.h)),
  };
}

/** A cell's top-left corner on the desktop. */
export function cellOrigin(cell: IconCell, desk: Size): Point {
  return { x: desk.w - (cell.col + 1) * ICON_CELL.w, y: cell.row * ICON_CELL.h };
}

/** The cell a point falls in, the nearest one in the grid when it falls outside. */
export function cellAt(point: Point, desk: Size, grid: Grid = gridOf(desk)): IconCell {
  const col = Math.floor((desk.w - point.x) / ICON_CELL.w);
  const row = Math.floor(point.y / ICON_CELL.h);
  return { col: clampIndex(col, grid.cols), row: clampIndex(row, grid.rows) };
}

const clampIndex = (value: number, count: number) => Math.max(0, Math.min(count - 1, value));
const key = ({ col, row }: IconCell) => `${col},${row}`;
const inside = ({ col, row }: IconCell, grid: Grid) => col >= 0 && row >= 0 && col < grid.cols && row < grid.rows;

/**
 * The default layout, as a desktop lays its icons out: down the rightmost column from the top in the order given, then down the next
 * one to the left; the last icon (Trash) apart, in the rightmost column's bottom cell. (A grid too small for them all, which no desktop
 * of 768x520 or more is, would run off its left.)
 */
export function defaultLayout(ids: readonly string[], grid: Grid): Record<string, IconCell> {
  const layout: Record<string, IconCell> = {};
  if (ids.length === 0) return layout;
  const bottom = { col: 0, row: grid.rows - 1 };
  layout[ids[ids.length - 1]] = bottom;
  let index = 0;
  const next = (): IconCell => {
    for (;;) {
      const cell = { col: Math.floor(index / grid.rows), row: index % grid.rows };
      index++;
      if (key(cell) !== key(bottom)) return cell;
    }
  };
  for (const id of ids.slice(0, -1)) layout[id] = next();
  return layout;
}

/** How many columns the default layout of `count` icons takes on a grid: one where its rows hold them all, more where they don't. */
export function defaultColumns(count: number, grid: Grid): number {
  const layout = defaultLayout(Array.from({ length: count }, (_, index) => String(index)), grid);
  return Math.max(1, ...Object.values(layout).map((cell) => cell.col + 1));
}

/**
 * The layout to draw: the saved one when it places every icon it knows on a cell this desktop has, the default otherwise (a screen
 * too small for a saved cell). An icon the save doesn't know (one added since it was saved, as Sectors was) takes its place in the
 * default layout when that cell is free, else the free cell nearest it (as `dropCell` chooses), and every saved cell stays where it
 * was. The saved one is kept as it is, so a larger window shows it again, and the next move saves the whole layout.
 */
export function layoutFor(saved: IconCells | null, ids: readonly string[], grid: Grid): Record<string, IconCell> {
  const known = saved ? ids.filter((id) => saved[id]) : [];
  if (saved && known.length > 0 && known.every((id) => inside(saved[id], grid))) {
    const cells = known.map((id) => key(saved[id]));
    if (new Set(cells).size === cells.length) {
      const layout: Record<string, IconCell> = Object.fromEntries(known.map((id) => [id, saved[id]]));
      const fallback = defaultLayout(ids, grid);
      for (const id of ids.filter((each) => !layout[each])) layout[id] = dropCell(id, fallback[id], layout, grid);
      // A grid with no free cell left for the new icon (none is that small) falls back to the default.
      if (new Set(ids.map((id) => key(layout[id]))).size === ids.length) return layout;
    }
  }
  return defaultLayout(ids, grid);
}

/**
 * Where an icon dropped on `target` lands: there if the cell is free (or its own), else the free cell nearest to where it was dropped,
 * measured between the cells' centres, the one nearer the top-right first on a tie.
 */
export function dropCell(id: string, target: IconCell, layout: Readonly<Record<string, IconCell>>, grid: Grid): IconCell {
  const taken = new Set(Object.entries(layout).filter(([other]) => other !== id).map(([, cell]) => key(cell)));
  if (!taken.has(key(target))) return target;
  let best: IconCell = layout[id] ?? target;
  let bestDistance = Infinity;
  for (let col = 0; col < grid.cols; col++) {
    for (let row = 0; row < grid.rows; row++) {
      if (taken.has(key({ col, row }))) continue;
      const dx = (col - target.col) * ICON_CELL.w;
      const dy = (row - target.row) * ICON_CELL.h;
      const distance = dx * dx + dy * dy;
      if (distance < bestDistance) {
        best = { col, row };
        bestDistance = distance;
      }
    }
  }
  return best;
}

const STEPS: Record<Direction, IconCell> = { up: { col: 0, row: -1 }, down: { col: 0, row: 1 }, left: { col: 1, row: 0 }, right: { col: -1, row: 0 } };

/** The keyboard's move: the next free cell from an icon's in a direction, over any taken ones; null at the grid's edge. */
export function stepCell(id: string, direction: Direction, layout: Readonly<Record<string, IconCell>>, grid: Grid): IconCell | null {
  const from = layout[id];
  if (!from) return null;
  const taken = new Set(Object.entries(layout).filter(([other]) => other !== id).map(([, cell]) => key(cell)));
  const step = STEPS[direction];
  for (let cell = { col: from.col + step.col, row: from.row + step.row }; inside(cell, grid); cell = { col: cell.col + step.col, row: cell.row + step.row })
    if (!taken.has(key(cell))) return cell;
  return null;
}

/** The icons in the order a reader meets them on the desktop: column by column from the right, each from the top. */
export function readingOrder(ids: readonly string[], layout: Readonly<Record<string, IconCell>>): string[] {
  return [...ids].sort((a, b) => layout[a].col - layout[b].col || layout[a].row - layout[b].row);
}
