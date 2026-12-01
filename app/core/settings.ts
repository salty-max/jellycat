import { useEffect } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export const PHOSPHORS = ["green", "amber", "white"] as const;
export type Phosphor = (typeof PHOSPHORS)[number];

export type Settings = {
  phosphor: Phosphor;
  scanlines: boolean;
  glow: boolean;
  /** Off by default, and never runs under prefers-reduced-motion (the CSS ignores it there). */
  flicker: boolean;
  /** The dither pattern on the desktop. */
  dither: boolean;
  /**
   * The system sounds (app/os/sound/). On by default, so a visitor who never chose hears them; a saved choice wins. Nothing is heard
   * before a click or a key, which is what the browser lets wake the audio.
   */
  sound: boolean;
  /**
   * Where the visitor put the desktop's icons, by icon id: a cell of the icon grid (app/os/desktop/surface/icon-grid.ts), its column
   * counted from the desktop's right edge and its row from the top. `null` is the default layout, worked out for each desktop's size.
   */
  icons: IconCells | null;
};

/** A cell of the desktop's icon grid: `col` from the right edge, `row` from the top, both from 0. */
export type IconCell = { col: number; row: number };
export type IconCells = Readonly<Record<string, IconCell>>;

export const DEFAULT_SETTINGS: Settings = { phosphor: "green", scanlines: true, glow: true, flicker: false, dither: true, sound: true, icons: null };

/** localStorage key the store persists under, and the head script reads. */
export const SETTINGS_KEY = "jelly-os:settings";
/**
 * The persisted shape's version: 2 added the icons' places. A version 1 state is read as it is (every choice in it stays valid, and the
 * icons keep their default layout); the head script reads both and ignores any other, as the store does. A change to the icon grid's
 * cells would bump it again and drop the saved places in `migrate`.
 */
export const SETTINGS_VERSION = 2;
const READ_VERSIONS = [1, SETTINGS_VERSION];

type Actions = {
  set: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  reset: () => void;
};

// skipHydration: the server and the first client render both use the defaults, so the markup matches; the saved values come in
// through rehydrateSettings() in an effect. First paint shows them anyway, through the <html data-*> attributes the head script sets.
export const useSettings = create<Settings & Actions>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      set: (key, value) => set({ [key]: value }),
      reset: () => set(DEFAULT_SETTINGS),
    }),
    {
      name: SETTINGS_KEY,
      version: SETTINGS_VERSION,
      skipHydration: true,
      partialize: ({ phosphor, scanlines, glow, flicker, dither, sound, icons }) => ({ phosphor, scanlines, glow, flicker, dither, sound, icons }),
      // Version 1 had the same fields but the icons: read as it is, then `merge` checks it.
      migrate: (saved, version) => (READ_VERSIONS.includes(version) ? saved : {}) as Settings,
      // Whatever is in storage is checked: a hand-edited or older value falls back to its default instead of reaching the page.
      merge: (saved, current) => ({ ...current, ...sanitize(saved) }),
    },
  ),
);

export function sanitize(value: unknown): Partial<Settings> {
  if (typeof value !== "object" || value === null) return {};
  const v = value as Record<string, unknown>;
  const out: Partial<Settings> = {};
  if (PHOSPHORS.includes(v.phosphor as Phosphor)) out.phosphor = v.phosphor as Phosphor;
  for (const key of ["scanlines", "glow", "flicker", "dither", "sound"] as const) if (typeof v[key] === "boolean") out[key] = v[key];
  if (v.icons === null) out.icons = null;
  else {
    const icons = sanitizeIcons(v.icons);
    if (icons) out.icons = icons;
  }
  return out;
}

/** The most icons a saved layout may name: the desktop has seven, so anything far past that is not ours. */
const MAX_ICONS = 32;
/** The farthest cell a saved layout may name, either way: far past any screen's grid. */
const MAX_CELL = 64;

/** A saved layout, if it is one: ids to whole cells within bounds, no two icons on one cell. Anything else is dropped whole. */
function sanitizeIcons(value: unknown): IconCells | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const entries = Object.entries(value as Record<string, unknown>);
  if (entries.length === 0 || entries.length > MAX_ICONS) return null;
  const out: Record<string, IconCell> = {};
  const taken = new Set<string>();
  for (const [id, cell] of entries) {
    if (typeof cell !== "object" || cell === null) return null;
    const { col, row } = cell as Record<string, unknown>;
    const whole = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= MAX_CELL;
    if (!whole(col) || !whole(row) || taken.has(`${col},${row}`)) return null;
    taken.add(`${col},${row}`);
    out[id] = { col, row };
  }
  return out;
}

/** Reads the saved settings into the store. Call it once, in an effect. */
export function rehydrateSettings(): void | Promise<void> {
  return useSettings.persist.rehydrate();
}

/**
 * The `<html data-*>` attributes for a set of settings: the head script's output, and what a story or a test compares it with.
 * `sound` has none: nothing about it shows at first paint, so the head script doesn't read it either.
 */
export function settingsAttributes(s: Settings): Record<string, string> {
  return {
    "data-phosphor": s.phosphor,
    "data-scanlines": String(s.scanlines),
    "data-glow": String(s.glow),
    "data-flicker": String(s.flicker),
    "data-dither": String(s.dither),
  };
}

/** Keeps <html data-*> in step with the store, so the CSS has one source whether the value came from the head script or a change. */
export function applySettings(s: Settings, root: HTMLElement = document.documentElement): void {
  for (const [name, value] of Object.entries(settingsAttributes(s))) root.setAttribute(name, value);
}

/**
 * The head script, as source text: it runs before first paint, reads the saved settings and sets the same attributes. It is a string
 * so root.tsx can inline it (scripts/csp.ts hashes it at build) and a test can run the very text that ships. It must stay free of
 * anything that needs a build step, and it never throws: private mode or a broken value leaves the defaults the markup already has.
 */
export const HEAD_SCRIPT = `(function(){try{var s=JSON.parse(localStorage.getItem(${JSON.stringify(SETTINGS_KEY)})||"null"),v=s&&${JSON.stringify(READ_VERSIONS)}.indexOf(s.version)>-1&&s.state;if(!v)return;var r=document.documentElement;if(${JSON.stringify(PHOSPHORS)}.indexOf(v.phosphor)>-1)r.setAttribute("data-phosphor",v.phosphor);["scanlines","glow","flicker","dither"].forEach(function(k){if(typeof v[k]==="boolean")r.setAttribute("data-"+k,String(v[k]))})}catch(e){}})()`;

/** Call once at the root: reads the saved settings in an effect (after hydration), then keeps <html data-*> in step with every change. */
export function useSettingsSync(): void {
  useEffect(() => {
    const unsubscribe = useSettings.subscribe((state) => applySettings(state));
    void rehydrateSettings();
    return unsubscribe;
  }, []);
}
