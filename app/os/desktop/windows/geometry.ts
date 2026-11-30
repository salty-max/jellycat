// The window manager's arithmetic, from the desktop mockup (mockups/phosphor-desktop.html): where a new window goes, how far a
// window may be dragged, how small it may get, and what zoom fills; and the opening composition, from the approved old-school mockup.
// All in the desktop's own pixels.
import { plainText, studioReadme } from "../../../core/studio";
import { LOCALES } from "../../../i18n/locale";

export type Rect = { x: number; y: number; w: number; h: number };
export type Size = { w: number; h: number };

/** Width of the icon column on the desktop's right (its 104px icons, 8px from the edge, 8px clear). Zoom and cascade keep clear of it. */
export const ICON_COLUMN = 120;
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
 * The studio Readme's two sizes of type (apps.css `.app-studio`): `large` leads the composition, `compact` is for a short or narrow
 * desktop. `name` is the name's line and the gap under it, `line` a line of the rest, `char` VT323's advance at that size (0.4em).
 */
export const STUDIO_TYPE = {
  large: { name: 72, line: 40, char: 12.8 },
  compact: { name: 60, line: 32, char: 9.6 },
} as const;
export type StudioType = keyof typeof STUDIO_TYPE;

// The Readme's text inside its window: 20px down and 30px in from its body on each side, the scroll bar's 16px taken from the right
// margin (apps.css `.app-studio`). Its lead's lines are what the composition places; the rest scrolls under them. The composition is
// placed once and keeps its places when the language changes, so it holds the lead of either language: each language's lines, its
// name left out.
const STUDIO_INSET = { w: 2 * 30, h: 2 * 20 };
const STUDIO_LEADS: readonly (readonly string[])[] = LOCALES.map((locale) => plainText(studioReadme(locale)).split("\n").slice(1));
/**
 * The Readme's text at its narrowest, in characters of its lead's type: the width the opening composition was approved at (at 1280x800
 * the Terminal keeps its full width left of Projects), so a lead whose lines are all shorter keeps that shape. Today the French lead's
 * longest line, 55 characters, sets the width instead, and the rest reads in lines of 55 to 63 characters, about a project's Readme
 * window's 58.
 */
export const STUDIO_MIN_CHARS = 54;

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
 * The Readme's body: as wide as the longest line of either language's lead, and at least `STUDIO_MIN_CHARS` across, when there is room;
 * as tall as the lead that takes the most lines, with a band of paper under it.
 */
export function studioBody(type: StudioType, room: number): Size {
  const longest = Math.max(STUDIO_MIN_CHARS, ...STUDIO_LEADS.flat().map((line) => line.length));
  const w = Math.min(Math.ceil(longest * STUDIO_TYPE[type].char) + STUDIO_INSET.w + 2, room);
  return { w, h: STUDIO_INSET.h + STUDIO_TYPE[type].name + studioLines(type, w) * STUDIO_TYPE[type].line + 32 };
}

/** Where the Readme's lead ends, from the window's top: Projects stays below it. */
export function studioTextEnd(type: StudioType, bodyWidth: number): number {
  return 2 + TITLE_BAR + 2 + STUDIO_INSET.h / 2 + STUDIO_TYPE[type].name + studioLines(type, bodyWidth) * STUDIO_TYPE[type].line;
}

/**
 * The width a window needs for its title bar to show a title whole beside its boxes (windows.css): the frame's 2px line and 4px band
 * each side, the title's 12px padding and 2px border each side round its text (VT323 at 28px, 11.2px a character), and the boxes'
 * 104px (6px from the title, three 30px squares 4px apart). Narrower, the bar moves the title left, then ends it in "…".
 */
export function titleBarWidth(title: string): number {
  return 2 * (2 + 4) + Math.ceil(title.length * 11.2) + 2 * (12 + 2) + 6 + 3 * 30 + 2 * 4;
}

/** The Terminal's title, whole in the composition at every size. */
const TERMINAL_TITLE = "Terminal";
/**
 * How much of the Terminal Projects leaves in view at its left: the frame's 6px, its title's box (at the bar's left, where a window
 * as narrow as the composition's smallest puts it), and 12px.
 */
export const TERMINAL_IN_VIEW = 2 + 4 + Math.ceil(TERMINAL_TITLE.length * 11.2) + 2 * (12 + 2) + 12;

/** Projects' and the Terminal's sizes in the composition on a desktop of 1280x754 (a 1280x800 screen). */
export const OPENING = {
  projects: framed(600, 280),
  terminal: framed(484, 216),
} as const;

export type Opening = { readme: Rect & { type: StudioType }; projects: Rect; terminal: Rect };

/**
 * The desktop's opening composition (the approved mockup's): the Readme at the upper left, Projects in front over its lower-right
 * corner, below and right of where the Readme's text ends, and a smaller Terminal at the lower left under the Readme. On a larger
 * desktop Projects and the Terminal grow (a third at most) and the Readme gains paper under its text, so the three hold it as the
 * mockup's do. A desktop too short or narrow for the Readme's large type gets its compact one; there, each window keeps at least the
 * minimum size, the Readme's text stays clear (Projects gets shorter first), and the Terminal takes what is left, behind Projects.
 */
export function opening(desk: Size): Opening {
  const right = desk.w - ICON_COLUMN; // windows stay clear of the icon column
  const room = { w: right - 2 * MARGIN, h: desk.h - 2 * MARGIN };
  const grow = clamp(Math.min(desk.w / 1280, desk.h / 754), 1, 4 / 3);
  const fit = (size: Size, max: Size): Size => clampSize(Math.min(size.w, max.w), Math.min(size.h, max.h));
  const projectsMin = 160;

  // The large type when Projects still fits under the Readme's text, the compact one otherwise; and when even that leaves Projects less
  // than 160px, the group starts at the top margin.
  const layout = (type: StudioType, y: number) => {
    const body = studioBody(type, room.w - CHROME.w);
    const readme = fit({ w: body.w + CHROME.w, h: Math.round((body.h + CHROME.h) * grow) }, room);
    return { type, readme, y, top: y + studioTextEnd(type, readme.w - CHROME.w) + 12 };
  };
  const fits = (option: { top: number }) => desk.h - MARGIN - option.top >= projectsMin;
  const usual = Math.round(clamp(desk.h * 0.11 - 30, MARGIN, 96));
  const options = [layout("large", usual), layout("compact", usual), layout("compact", MARGIN)];
  const { type, readme, y, top } = options.find(fits) ?? options[2];

  const wanted = fit({ w: OPENING.projects.w * grow, h: OPENING.projects.h * grow }, { w: room.w, h: desk.h - MARGIN - top });
  // The room around the group is shared out as the mockup leaves it: a little to the left and above, the rest right and below.
  const x = Math.round(clamp((right - (readme.w * 0.66 + wanted.w)) * 0.2, MARGIN, 120));
  const tx = Math.max(MARGIN, x - 40);
  // Projects leaves the Terminal's title in view at its left, on the narrowest desktop too.
  const projects = { ...wanted, w: Math.max(MIN_SIZE.w, Math.min(wanted.w, right - MARGIN - tx - TERMINAL_IN_VIEW)) };
  // Projects: from two thirds across the Readme, just under its last line; pulled back (and up, when even its minimum doesn't fit)
  // where the desktop ends.
  const px = Math.round(clamp(x + readme.w * 0.66, MARGIN, right - MARGIN - projects.w));
  const py = Math.round(clamp(top, MARGIN, desk.h - MARGIN - projects.h));

  // The Terminal: under the Readme, a little further left, as wide as the room left of Projects (and never narrower than its title
  // bar needs, behind Projects where that room is less) and as tall as the room below.
  const below = y + readme.h + 24;
  const terminal = fit(
    { w: OPENING.terminal.w * grow, h: OPENING.terminal.h * grow },
    { w: Math.max(titleBarWidth(TERMINAL_TITLE), px - MARGIN - tx), h: Math.max(MIN_SIZE.h, desk.h - MARGIN - below) },
  );
  const ty = Math.max(MARGIN, Math.min(below, desk.h - MARGIN - terminal.h));
  return { readme: { x, y, ...readme, type }, projects: { x: px, y: py, ...projects }, terminal: { x: tx, y: ty, ...terminal } };
}
