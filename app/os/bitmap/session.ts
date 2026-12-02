// What Bitmap keeps while the page lasts, and what its status says (docs/design.md Bitmap). In the window's chunk.

import { Drawing, HEIGHT, WIDTH, type Pattern, type Point, type Tool } from "./model";
import type { BitmapWords } from "./text";

/**
 * What lasts while the page does: the drawing (and its Undo), the tool, the pattern and the keyboard's cursor. A window closed and
 * opened again finds them as they were; a reload starts over. Nothing is stored.
 */
export type Session = { drawing: Drawing; tool: Tool; pattern: Pattern; cursor: Point };

export const newSession = (): Session => ({ drawing: new Drawing(), tool: "pencil", pattern: "ink", cursor: { x: WIDTH / 2, y: HEIGHT / 2 } });

let kept: Session | null = null;
/** The page's one session, made when Bitmap first opens. */
export const keptSession = () => (kept ??= newSession());

/** What the status says, as data, worded when drawn so it follows the language switch. */
export type Said =
  | { kind: "at"; x: number; y: number; ink: boolean }
  | { kind: "corner"; x: number; y: number }
  | { kind: "dropped" }
  | { kind: "refused" }
  | { kind: "tools"; tool: Tool; pattern: Pattern };

/** The status's words for what it says, in the page's language. */
export function words(said: Said | null, t: BitmapWords): string {
  if (!said) return "";
  switch (said.kind) {
    case "at":
      return said.ink ? t.onInk(said.x, said.y) : t.onPaper(said.x, said.y);
    case "corner":
      return t.corner(said.x, said.y);
    case "dropped":
      return t.cornerDropped;
    case "refused":
      return t.copyRefused;
    case "tools":
      return `${t[said.tool]}, ${t[said.pattern]}`;
  }
}
