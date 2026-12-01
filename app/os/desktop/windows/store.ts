import { create } from "zustand";

import { cascade, centered, clampPosition, clampSize, zoomRect, type Rect, type Size } from "./geometry";

export type WindowState = Rect & {
  id: string;
  /** The registry's key: which component fills the window. */
  app: string;
  /** A title of its own, for a window whose app the desktop doesn't name (app/os/desktop/apps/titles.ts names the rest, when drawn). */
  title?: string;
  /** What the app is given besides its window id. */
  props: Record<string, unknown>;
  /** Its place in the opening order: the layer renders in this order, so a raised window never moves in the DOM (that would drop its pointer capture and its focus). */
  seq: number;
  collapsed: boolean;
  /** Where the window was before zoom; set while zoomed. */
  restore: Rect | null;
};

export type OpenOptions = {
  /** A second open with the same id focuses the window instead of opening another. Defaults to the app id. */
  id?: string;
  app: string;
  /** A title of its own; the desktop's apps leave it out, their titles following the page's language (apps/titles.ts). */
  title?: string;
  size: Size;
  props?: Record<string, unknown>;
  /** Placed in the middle instead of cascaded, for a window that stands in for a dialog. */
  center?: boolean;
  /** Placed here instead (where the studio's Readme opens: geometry.ts `opening`). */
  at?: { x: number; y: number };
};

type WindowsState = {
  desk: Size;
  /** Back to front: the last one is in front. A window's z-index is its place here. */
  order: string[];
  windows: Record<string, WindowState>;
  /** Windows opened so far; numbers each one's `seq`. */
  opened: number;
  /** The last window opened again while already open: it takes the focus in (the window's own effect watches this). */
  entered: { id: string; n: number } | null;
  /**
   * The desktop itself is in front: its icons or its bare surface were clicked or took the focus since a window last did. No window
   * is active then (none shows its stripes), and the menu bar shows the desktop's menus. A window that opens, or is clicked or focused,
   * takes the front back.
   */
  onDesk: boolean;
};

type Actions = {
  setDesk: (desk: Size) => void;
  /** The desktop came in front (a click or the focus on its icons or its bare surface). */
  toDesk: () => void;
  open: (options: OpenOptions) => string;
  focus: (id: string) => void;
  close: (id: string) => void;
  toggleCollapse: (id: string) => void;
  toggleZoom: (id: string) => void;
  moveTo: (id: string, x: number, y: number) => void;
  moveBy: (id: string, dx: number, dy: number) => void;
  resizeTo: (id: string, w: number, h: number) => void;
  resizeBy: (id: string, dw: number, dh: number) => void;
};

// The first cascade step no open window already sits on, so a new window never hides one exactly.
function freeSlot(state: Pick<WindowsState, "windows" | "desk">, size: Size) {
  const taken = Object.values(state.windows);
  for (let index = 0; ; index++) {
    const at = cascade(index, size, state.desk);
    if (index > taken.length || !taken.some((win) => win.x === at.x && win.y === at.y)) return at;
  }
}

// The desktop's size until the layer measures it: the mockup's frame.
const DEFAULT_DESK: Size = { w: 652, h: 456 };

// A window added to the stack, in front: where `at` says, in the middle for a dialog, or at the next free cascade step. It is no larger
// than the desktop less an 8px margin all round (nor smaller than the minimum), so a small desktop still shows all of a window it opens.
function added(state: Pick<WindowsState, "windows" | "order" | "opened" | "onDesk"> & { desk?: Size }, options: OpenOptions, desk: Size = state.desk ?? DEFAULT_DESK) {
  const { id, app, title, props = {}, center = false, at } = options;
  const size = clampSize(Math.min(options.size.w, desk.w - 16), Math.min(options.size.h, desk.h - 16));
  const windowId = id ?? app;
  const place = at ?? (center ? centered(size, desk) : freeSlot({ windows: state.windows, desk }, size));
  const window: WindowState = { id: windowId, app, ...(title === undefined ? {} : { title }), props, ...place, ...size, collapsed: false, restore: null, seq: state.opened };
  return { windows: { ...state.windows, [windowId]: window }, order: [...state.order, windowId], opened: state.opened + 1, onDesk: false };
}

export const useWindows = create<WindowsState & Actions>()((set, get) => {
  const update = (id: string, change: (window: WindowState) => Partial<WindowState>) =>
    set((state) => {
      const current = state.windows[id];
      return current ? { windows: { ...state.windows, [id]: { ...current, ...change(current) } } } : state;
    });

  return {
    desk: DEFAULT_DESK,
    order: [],
    windows: {},
    opened: 0,
    entered: null,
    onDesk: false,

    // A smaller desktop pulls the windows back in, so none is left with its title bar out of reach.
    setDesk: (desk) =>
      set((state) => {
        if (state.desk.w === desk.w && state.desk.h === desk.h) return state;
        const windows = Object.fromEntries(
          Object.entries(state.windows).map(([id, win]) => {
            const next = { ...win, ...clampPosition(win.x, win.y, win.w, desk) };
            if (win.restore) next.restore = { ...win.restore, ...clampPosition(win.restore.x, win.restore.y, win.restore.w, desk) };
            return [id, next];
          }),
        );
        return { desk, windows };
      }),

    toDesk: () => set((state) => (state.onDesk ? state : { onDesk: true })),

    open: (options) => {
      const windowId = options.id ?? options.app;
      if (get().windows[windowId]) {
        get().focus(windowId);
        set((state) => ({ entered: { id: windowId, n: (state.entered?.n ?? 0) + 1 } }));
        return windowId;
      }
      set((state) => added(state, options));
      return windowId;
    },

    focus: (id) =>
      set((state) => {
        if (!state.windows[id]) return state;
        if (state.order[state.order.length - 1] === id) return state.onDesk ? { onDesk: false } : state;
        return { order: [...state.order.filter((other) => other !== id), id], onDesk: false };
      }),

    // The window behind comes to the front.
    close: (id) =>
      set((state) => {
        if (!state.windows[id]) return state;
        const windows = { ...state.windows };
        delete windows[id];
        return { windows, order: state.order.filter((other) => other !== id) };
      }),

    toggleCollapse: (id) => update(id, ({ collapsed }) => ({ collapsed: !collapsed })),

    // Zoom fills the desktop and unfolds a collapsed window; a second zoom puts it back where it was.
    toggleZoom: (id) =>
      update(id, (window) => {
        if (window.restore) return { ...window.restore, restore: null, collapsed: false };
        const { x, y, w, h } = window;
        return { ...zoomRect(get().desk), restore: { x, y, w, h }, collapsed: false };
      }),

    moveTo: (id, x, y) => update(id, (window) => clampPosition(x, y, window.w, get().desk)),
    moveBy: (id, dx, dy) => update(id, (window) => clampPosition(window.x + dx, window.y + dy, window.w, get().desk)),
    resizeTo: (id, w, h) => update(id, () => clampSize(w, h)),
    resizeBy: (id, dw, dh) => update(id, (window) => clampSize(window.w + dw, window.h + dh)),
  };
});

/** The id of the window on top of the stack, or null. */
export const selectActive = (state: WindowsState) => state.order[state.order.length - 1] ?? null;

/** The id of the window in front, or null when the desktop is (its icons or its surface were clicked last, or no window is open). */
export const selectFront = (state: WindowsState) => (state.onDesk ? null : selectActive(state));
