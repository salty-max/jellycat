// Bitmap's words (docs/phase-3.md §5, docs/i18n-plan.md 2): the tools and the patterns, the surface's name, what the status says, and
// File's and Edit's items while Bitmap is in front (the menus read them from here, in the desktop's chunk). The window's name, `Bitmap`
// in both languages, is common.ts's. The French follows the glossary; the user reads it before the release.

import { texts, type Text } from "../../i18n/text";

const english = {
  /** The two radio groups beside the drawing. */
  tools: "Tools",
  patterns: "Patterns",
  pencil: "Pencil",
  eraser: "Eraser",
  line: "Line",
  box: "Box",
  fill: "Fill",
  ink: "Ink",
  paper: "Paper",
  checks: "Checks",
  dots: "Dots",
  diagonal: "Diagonal",
  stripes: "Stripes",
  /** The surface, as a screen reader meets it: an application, so the arrows, Space and Enter reach it in browse mode. */
  drawing: "Drawing, 128 by 96",
  /** The status, as the keyboard's cursor moves: where it is and what the drawing holds there. */
  onInk: (x: number, y: number) => `x ${x}, y ${y}, ink`,
  onPaper: (x: number, y: number) => `x ${x}, y ${y}, paper`,
  /** A line's or a box's first corner, set with Space or Enter; Esc drops it. */
  corner: (x: number, y: number) => `first corner: x ${x}, y ${y}`,
  cornerDropped: "corner dropped",
  /** Copy, where the browser doesn't let the page write a picture to the clipboard. */
  copyRefused: "the browser did not allow the copy",
  /** The window's code could not be loaded. Plain, as the Lab's. */
  noBitmap: "could not load Bitmap",
  /** File's and Edit's items while Bitmap is in front (Close Window and Copy are the desktop's). */
  newDrawing: "New",
  saveAsPng: "Save as PNG...",
  undo: "Undo",
};

export const bitmapText = texts(english, {
  tools: "Outils",
  patterns: "Motifs",
  pencil: "Crayon",
  eraser: "Gomme",
  line: "Ligne",
  box: "Cadre",
  fill: "Remplir",
  ink: "Encre",
  paper: "Papier",
  checks: "Damier",
  dots: "Points",
  diagonal: "Diagonales",
  stripes: "Rayures",
  drawing: "Dessin, 128 sur 96",
  onInk: (x, y) => `x ${x}, y ${y}, encre`,
  onPaper: (x, y) => `x ${x}, y ${y}, papier`,
  corner: (x, y) => `premier coin\u00a0: x ${x}, y ${y}`,
  cornerDropped: "coin abandonné",
  copyRefused: "le navigateur n'a pas autorisé la copie",
  noBitmap: "impossible de charger Bitmap",
  newDrawing: "Nouveau",
  saveAsPng: "Enregistrer en PNG...",
  undo: "Annuler",
});

export type BitmapWords = Text<typeof english>;
