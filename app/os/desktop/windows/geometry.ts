// The window manager's arithmetic, from the desktop mockup (mockups/phosphor-desktop.html): where a new window goes, how far a
// window may be dragged, how small it may get, and what zoom fills; and where the studio's Readme opens, alone, when the desktop starts.
// All in the desktop's own pixels.
import { plainText, studioReadme } from "../../../core/studio";
import { LOCALES } from "../../../i18n/locale";

export type Rect = { x: number; y: number; w: number; h: number };
export type Size = { w: number; h: number };

/**
 * Width of the icon column on the desktop's right: one column of the icon grid (surface/icon-grid.ts), flush with the edge, its widest
 * label (a nine-letter one) 9px clear of either side. Zoom, cascade and the opening Readme keep clear of it.
 */
export const ICON_COLUMN = 128;
/** The title bar's height. */
export const TITLE_BAR = 42;
/** A window's collapsed height: its title bar and the 2px frame above and below. */
export const COLLAPSED_HEIGHT = TITLE_BAR + 4;
/**
 * What the frame takes around a window's body (windows.css): across, the 2px line, the 4px band and the body's own 2px line on each
 * side; down, the line, the title bar and the body's line above, the body's line, the band and the line below.
 */
export const CHROME: Size = { w: 2 * (2 + 4 + 2), h: 2 + TITLE_BAR + 2 + (2 + 4 + 2) };
/** How much of a window must stay on the desktop when it is dragged out: 60px across, the title bar down. */
export const KEEP_VISIBLE = 60;
export const MIN_SIZE: Size = { w: 220, h: 120 };
/** The keyboard's step for arrows (move) and Shift+arrows (resize). */
export const KEY_STEP = 8;

const MARGIN = 8;

/** A window's size for a body of `w`×`h`: the frame added (`CHROME`). */
export function framed(w: number, h: number): Size {
  return { w: w + CHROME.w, h: h + CHROME.h };
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** The mockup's drag clamp: 60px of the window stays in view across, and the title bar never leaves the top or the bottom. */
export function clampPosition(x: number, y: number, w: number, desk: Size): { x: number; y: number } {
  return {
    x: Math.round(clamp(x, KEEP_VISIBLE - w, desk.w - KEEP_VISIBLE)),
    y: Math.round(clamp(y, 0, desk.h - TITLE_BAR)),
  };
}

/** The mockup's resize clamp: a minimum size, no maximum. */
export function clampSize(w: number, h: number): Size {
  return { w: Math.max(MIN_SIZE.w, Math.round(w)), h: Math.max(MIN_SIZE.h, Math.round(h)) };
}

/** Each new window steps 26px right and 24px down from the one before it, and stays clear of the icon column and the bottom edge. */
export function cascade(index: number, size: Size, desk: Size): { x: number; y: number } {
  return {
    x: Math.max(MARGIN, Math.min(16 + index * 26, desk.w - size.w - ICON_COLUMN)),
    y: Math.max(MARGIN, Math.min(10 + index * 24, desk.h - size.h - MARGIN)),
  };
}

/** A dialog sits in the middle, a little above the centre. */
export function centered(size: Size, desk: Size): { x: number; y: number } {
  return { x: Math.round((desk.w - size.w) / 2), y: Math.round((desk.h - size.h) / 2.5) };
}

/** What zoom fills: the desktop less the icon column and an 8px margin. */
export function zoomRect(desk: Size): Rect {
  return { x: MARGIN, y: MARGIN, w: Math.max(MIN_SIZE.w, desk.w - ICON_COLUMN - MARGIN), h: Math.max(MIN_SIZE.h, desk.h - 2 * MARGIN) };
}

/**
 * The studio Readme's two sizes of type (apps.css `.app-studio`): `large` where the desktop has the room, `compact` for a short or narrow
 * desktop. `name` is the name's line and the gap under it, `line` a line of the rest, `char` VT323's advance at that size (0.4em).
 */
export const STUDIO_TYPE = {
  large: { name: 72, line: 40, char: 12.8 },
  compact: { name: 60, line: 32, char: 9.6 },
} as const;
export type StudioType = keyof typeof STUDIO_TYPE;

// The Readme's text inside its window: 20px down and 30px in from its body on each side, the scroll bar's 16px taken from the right
// margin (apps.css `.app-studio`). Its lead's lines size the window; the rest scrolls under them. The window is sized once and keeps its
// size when the language changes, so it holds the lead of either language: each language's lines, its name left out.
const STUDIO_INSET = { w: 2 * 30, h: 2 * 20 };
const STUDIO_LEADS: readonly (readonly string[])[] = LOCALES.map((locale) => plainText(studioReadme(locale)).split("\n").slice(1));
/** How many lines a lead takes in a text `fits` characters wide: each of its lines wrapped at the spaces, as the window wraps it. */
export function leadRows(lines: readonly string[], fits: number): number {
  return lines.reduce((count, line) => {
    let rows = 1;
    let used = 0;
    for (const word of line.split(" ")) {
      const need = used === 0 ? word.length : used + 1 + word.length;
      if (need > fits && used > 0) {
        rows++;
        used = word.length;
      } else used = need;
    }
    return count + rows;
  }, 0);
}

/** How many characters of the lead's type a line of the Readme's text holds at a body width. */
export const studioFits = (type: StudioType, bodyWidth: number) => Math.max(1, Math.floor((bodyWidth - STUDIO_INSET.w) / STUDIO_TYPE[type].char));

/** How many lines the Readme's text takes at a body width: the lead of the language that takes the most there. */
function studioLines(type: StudioType, bodyWidth: number): number {
  const fits = studioFits(type, bodyWidth);
  return Math.max(...STUDIO_LEADS.map((lines) => leadRows(lines, fits)));
}

/**
 * The Readme's body at its smallest: as wide as the longest line of either language's lead (the French's 55 characters) when there is
 * room; as tall as the lead that takes the most lines, with a band of paper under it.
 */
export function studioBody(type: StudioType, room: number): Size {
  const longest = Math.max(...STUDIO_LEADS.flat().map((line) => line.length));
  const w = Math.min(Math.ceil(longest * STUDIO_TYPE[type].char) + STUDIO_INSET.w + 2, room);
  return { w, h: STUDIO_INSET.h + STUDIO_TYPE[type].name + studioLines(type, w) * STUDIO_TYPE[type].line + 32 };
}

/**
 * The desktop's opening, and the Readme's place whenever it opens: the studio's Readme alone, centred across the room left of the icons
 * (`iconColumns` of them: the columns their default layout takes, two where the desktop's rows don't hold all eight), as tall as the
 * desktop less a margin above and below (the same margin, 8px on the smallest desktop and up to 96px on a tall one), so the rest of the
 * Readme shows under its lead and scrolls. Its large type where that room has the width for the lead's lines whole and the desktop the
 * height for the lead and the band under it; the compact type otherwise, its lines wrapped where even that is too wide.
 */
export function opening(desk: Size, iconColumns = 1): Rect & { type: StudioType } {
  const right = Math.max(MIN_SIZE.w + 2 * MARGIN, desk.w - iconColumns * ICON_COLUMN); // clear of the icons
  const room = { w: right - 2 * MARGIN, h: desk.h - 2 * MARGIN };
  const y = Math.round(clamp(desk.h * 0.11 - 30, MARGIN, 96));
  const tall = desk.h - 2 * y;
  const large = studioBody("large", Infinity);
  const type: StudioType = large.w + CHROME.w <= room.w && large.h + CHROME.h <= tall ? "large" : "compact";
  const body = studioBody(type, room.w - CHROME.w);
  const w = Math.max(MIN_SIZE.w, body.w + CHROME.w);
  const h = Math.max(MIN_SIZE.h, Math.min(room.h, Math.max(body.h + CHROME.h, tall)));
  const x = Math.round(clamp((right - w) / 2, MARGIN, Math.max(MARGIN, right - MARGIN - w)));
  return { x, y: Math.round(clamp(y, MARGIN, desk.h - MARGIN - h)), w, h, type };
}
