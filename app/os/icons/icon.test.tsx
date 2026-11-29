import { render } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { ICON_GRIDS, LARGE_ICON_COLS, LARGE_ICON_GRIDS } from "./grids";
import { Icon, LargeIcon } from "./icon";
import { PIXEL_ICON_NAMES } from "./names";

// The pixel icons (docs/design.md Icons): every small icon has its large one, 24 cells across, drawn on whole cells and centred, so at
// 2x, 3x and 4x it lands on whole pixels in the even-width slots the desktop gives it.

const svg = (container: HTMLElement) => container.querySelector("svg")!;

describe("the large icons", () => {
  test("there is one for every small icon, and no other", () => {
    expect(Object.keys(LARGE_ICON_GRIDS).sort()).toEqual(Object.keys(ICON_GRIDS).sort());
  });

  test.each(PIXEL_ICON_NAMES)("%s is 24 cells across, of outline, inside and nothing, and centred", (name) => {
    const grid = LARGE_ICON_GRIDS[name];
    for (const row of grid) expect(row).toMatch(new RegExp(`^[#o.]{${LARGE_ICON_COLS}}$`));
    const painted = grid.flatMap((row) => [...row].flatMap((cell, x) => (cell === "." ? [] : [x])));
    expect(Math.min(...painted)).toBe(LARGE_ICON_COLS - 1 - Math.max(...painted));
    // An outline the eye reads at 3x and 4x: no icon shorter than the mockup's flattest (the disk) or taller than its page.
    expect(grid.length).toBeGreaterThanOrEqual(14);
    expect(grid.length).toBeLessThanOrEqual(17);
  });

  test("draws 72px across at 3x and 96px at 4x, as tall as its art", () => {
    const { container, rerender } = render(<LargeIcon name="folder" />);
    expect(svg(container)).toHaveAttribute("width", "72");
    expect(svg(container)).toHaveAttribute("height", String(3 * LARGE_ICON_GRIDS.folder.length));
    expect(svg(container)).toHaveAttribute("viewBox", `0 0 24 ${LARGE_ICON_GRIDS.folder.length}`);
    rerender(<LargeIcon name="folder" scale={4} />);
    expect(svg(container)).toHaveAttribute("width", "96");
    expect(svg(container)).toHaveAttribute("height", String(4 * LARGE_ICON_GRIDS.folder.length));
  });

  test("stands on the foot of a taller box, the rows above it empty", () => {
    const { container } = render(<LargeIcon name="folder" scale={4} rows={17} />);
    const pad = 17 - LARGE_ICON_GRIDS.folder.length;
    expect(svg(container)).toHaveAttribute("height", "68");
    expect(svg(container)).toHaveAttribute("viewBox", `0 ${-pad} 24 17`);
  });

  test("turns inside out when selected, as the small ones do", () => {
    const { container, rerender } = render(<LargeIcon name="trash" />);
    const fills = () => [...container.querySelectorAll("path")].map((path) => path.getAttribute("fill"));
    expect(fills()).toEqual(["var(--phosphor-bg)", "currentColor"]);
    rerender(<LargeIcon name="trash" inverted />);
    expect(fills()).toEqual(["currentColor", "var(--phosphor-bg)"]);
  });
});

describe("the small icons", () => {
  test("keep their 16×16 box with the art at the top, as the phone draws them", () => {
    const { container } = render(<Icon name="disk" />);
    expect(svg(container)).toHaveAttribute("width", "32");
    expect(svg(container)).toHaveAttribute("height", "32");
    expect(svg(container)).toHaveAttribute("viewBox", "0 0 16 16");
  });
});
