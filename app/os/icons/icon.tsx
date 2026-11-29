import { GLYPH_GRIDS, ICON_GRIDS, LARGE_ICON_COLS, LARGE_ICON_GRIDS } from "./grids";
import { BrandMark } from "../../brand/mark";

import type { GlyphName, IconName, PixelIconName } from "./names";

type Grid = readonly string[];

// One <path> of unit squares for every cell that holds `mark`. Each cell is drawn on its own (no merging), so the shapes stay on
// the pixel grid and the SVG renders the same at any scale.
function cells(grid: Grid, mark: string): string {
  let d = "";
  grid.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] === mark) d += `M${x} ${y}h1v1h-1z`;
  });
  return d;
}

type PixelProps = {
  grid: Grid;
  /** Screen pixels per cell. */
  scale: number;
  /** The box in cells: 16×16 for a small icon, 8×8 for a title-bar glyph, 24 across for a large icon. */
  cols: number;
  rows: number;
  /** Empty rows above the grid's first: a large icon in a taller box stands on its foot. */
  pad?: number;
  /** Outline in the tube's black and the inside in the phosphor, for a selected icon. */
  inverted?: boolean;
  className?: string;
};

// A grid's missing rows are empty: below it, or above it by `pad` (the view box starts that many rows up), whole cells either way.
function Pixels({ grid, scale, cols, rows, pad = 0, inverted = false, className }: PixelProps) {
  const outline = inverted ? "var(--phosphor-bg)" : "currentColor";
  const inside = inverted ? "currentColor" : "var(--phosphor-bg)";
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={cols * scale}
      height={rows * scale}
      viewBox={`0 ${-pad} ${cols} ${rows}`}
      shapeRendering="crispEdges"
      className={className}
      style={{ display: "block", flex: "none" }}
    >
      <path d={cells(grid, "o")} fill={inside} />
      <path d={cells(grid, "#")} fill={outline} />
    </svg>
  );
}

type IconProps = { inverted?: boolean; className?: string };

/** A small icon, 16 cells square: 32px at scale 2 (a folder's list, the phone). The cat uses the shared brand art; other icons use their 16×16 grids. */
export function Icon({ name, scale = 2, ...rest }: IconProps & { name: IconName; scale?: 1 | 2 }) {
  if (name === "cat") return <BrandMark size={16 * scale} {...rest} />;
  return <Pixels grid={ICON_GRIDS[name]} scale={scale} cols={16} rows={16} {...rest} />;
}

/**
 * A large icon, 24 cells across and as tall as its art: 72px across at scale 3 (the desktop's column, an Info window), 96px at 4 (a folder's
 * icon view). `rows` gives it a taller box, the art at its foot, so a row of different icons keeps its labels in line.
 */
export function LargeIcon({ name, scale = 3, rows, ...rest }: IconProps & { name: PixelIconName; scale?: 3 | 4; rows?: number }) {
  const grid = LARGE_ICON_GRIDS[name];
  const box = Math.max(rows ?? 0, grid.length);
  return <Pixels grid={grid} scale={scale} cols={LARGE_ICON_COLS} rows={box} pad={box - grid.length} {...rest} />;
}

/** An 8×8 title-bar glyph (close, collapse, zoom, arrows), at 1× or 2×. */
export function Glyph({ name, scale = 1, ...rest }: IconProps & { name: GlyphName; scale?: 1 | 2 }) {
  return <Pixels grid={GLYPH_GRIDS[name]} scale={scale} cols={8} rows={8} {...rest} />;
}

export const DiskIcon = (props: IconProps & { scale?: 1 | 2 }) => <Icon name="disk" {...props} />;
export const FolderIcon = (props: IconProps & { scale?: 1 | 2 }) => <Icon name="folder" {...props} />;
export const DocIcon = (props: IconProps & { scale?: 1 | 2 }) => <Icon name="doc" {...props} />;
export const TermIcon = (props: IconProps & { scale?: 1 | 2 }) => <Icon name="term" {...props} />;
export const TrashIcon = (props: IconProps & { scale?: 1 | 2 }) => <Icon name="trash" {...props} />;
export const PanelIcon = (props: IconProps & { scale?: 1 | 2 }) => <Icon name="panel" {...props} />;
export const CatIcon = (props: IconProps & { scale?: 1 | 2 }) => <Icon name="cat" {...props} />;
export const AppIcon = (props: IconProps & { scale?: 1 | 2 }) => <Icon name="app" {...props} />;
