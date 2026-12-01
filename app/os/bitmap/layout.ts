// Bitmap's window, measured (docs/design.md Bitmap): read by launch.ts, in the desktop's chunk, to size the window, and by the window,
// a chunk of its own, to pick the surface's scale. Numbers only, so the desktop's chunk carries nothing of the app's code.

import type { Size } from "../desktop/windows/geometry";

/** The bitmap's size in its own pixels (model.ts holds the same). */
const BITMAP = { w: 128, h: 96 };

/** Across the body: its padding, the tools' column and the gap after it; then the surface's 2px frame, and room for the grip. */
const LEFT = 10 + 120 + 12;
const RIGHT = 20;
/** Down the body: the info line (32px and its padding and rule), the padding above and below the surface. */
const ABOVE = 40 + 10;
const BELOW = 10;
const FRAME = 2;

/** The body at 4x (the mockup's, 688x456) and at 3x, tall enough for the tools' column (the smallest desktop, 768x520, holds it). */
export const BODY = { large: { w: 688, h: 456 }, small: { w: 560, h: 400 } } as const satisfies Record<string, Size>;

/** The scale the surface is drawn at in a body this size: the largest whole one from 4 down that it holds, never a fraction. */
export function surfaceScale(body: Size): number {
  for (let scale = 4; scale > 1; scale--) {
    if (LEFT + BITMAP.w * scale + 2 * FRAME + RIGHT <= body.w && ABOVE + BITMAP.h * scale + 2 * FRAME + BELOW <= body.h) return scale;
  }
  return 1;
}
