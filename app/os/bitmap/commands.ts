// What the menu bar asks of Bitmap while it is in front (docs/design.md Desktop, the menu map): File's New and Save as PNG..., Edit's
// Undo and Copy. In the desktop's chunk, as the menus are; the window, a chunk of its own, puts its commands here when its code is
// there and takes them back when it closes, and says whether Undo has a step to take back.

import { create } from "zustand";

export type BitmapCommands = {
  /** New: the drawing cleared, as one step Undo takes back. */
  clear: () => void;
  /** Save as PNG...: the drawing downloaded as `bitmap.png`. */
  save: () => void;
  /** Copy: the same picture on the clipboard. Called from the item's click, the gesture the browser asks for. */
  copy: () => void;
  undo: () => void;
  /** The keys back to the drawing, once a menu has closed. */
  focus: () => void;
};

type BitmapState = { commands: BitmapCommands | null; canUndo: boolean };

export const useBitmap = create<BitmapState>(() => ({ commands: null, canUndo: false }));
