import { describe, expect, it } from "vitest";

import { plainText, studioReadme } from "../../../core/studio";
import { LOCALES } from "../../../i18n/locale";
import {
  cascade,
  centered,
  CHROME,
  clampPosition,
  leadRows,
  clampSize,
  ICON_COLUMN,
  MIN_SIZE,
  opening,
  OPENING,
  STUDIO_MIN_CHARS,
  STUDIO_TYPE,
  studioBody,
  studioFits,
  studioTextEnd,
  TERMINAL_IN_VIEW,
  TITLE_BAR,
  titleBarWidth,
  zoomRect,
  type Rect,
} from "./geometry";

const desk = { w: 652, h: 456 };

describe("clampPosition", () => {
  it("keeps 60px of the window in view across and the title bar on the desktop", () => {
    expect(clampPosition(-1000, -50, 300, desk)).toEqual({ x: -240, y: 0 });
    expect(clampPosition(1000, 1000, 300, desk)).toEqual({ x: 592, y: 456 - TITLE_BAR });
  });
  it("leaves a position inside alone", () => {
    expect(clampPosition(40, 30, 300, desk)).toEqual({ x: 40, y: 30 });
  });
});

describe("clampSize", () => {
  it("has a minimum of 220×120 and no maximum", () => {
    expect(clampSize(10, 10)).toEqual({ w: 220, h: 120 });
    expect(clampSize(5000, 4000)).toEqual({ w: 5000, h: 4000 });
  });
});

describe("cascade", () => {
  it("steps 26px right and 24px down", () => {
    expect(cascade(0, { w: 300, h: 200 }, desk)).toEqual({ x: 16, y: 10 });
    expect(cascade(2, { w: 300, h: 200 }, desk)).toEqual({ x: 68, y: 58 });
  });
  it("stays clear of the icon column and the bottom edge", () => {
    expect(cascade(50, { w: 300, h: 200 }, desk)).toEqual({ x: 652 - 300 - ICON_COLUMN, y: 456 - 200 - 8 });
  });
  it("never goes under the 8px margin", () => {
    expect(cascade(0, { w: 640, h: 450 }, desk)).toEqual({ x: 8, y: 8 });
  });
});

it("centres a dialog, a little above the middle", () => {
  expect(centered({ w: 320, h: 140 }, desk)).toEqual({ x: 166, y: 126 });
});

it("zoom fills the desktop less the icon column and an 8px margin", () => {
  expect(zoomRect(desk)).toEqual({ x: 8, y: 8, w: 652 - ICON_COLUMN - 8, h: 440 });
});

describe("opening", () => {
  const inside = (rect: Rect, room: { w: number; h: number }) =>
    rect.x >= 8 && rect.y >= 8 && rect.x + rect.w <= room.w - ICON_COLUMN && rect.y + rect.h <= room.h - 8;
  // A 1280x800 screen, a 1600x1000 one, a 1024x768 one and the smallest the desktop takes (768x520), less the menu bar.
  const desks = [
    { w: 1280, h: 754 },
    { w: 1600, h: 954 },
    { w: 1024, h: 722 },
    { w: 768, h: 474 },
  ];

  it.each(desks)("keeps every window on the desktop, clear of the icon column, at least the minimum size (%o)", (room) => {
    const { readme, projects, terminal } = opening(room);
    for (const rect of [readme, projects, terminal]) {
      expect(inside(rect, room)).toBe(true);
      expect(rect.w).toBeGreaterThanOrEqual(MIN_SIZE.w);
      expect(rect.h).toBeGreaterThanOrEqual(MIN_SIZE.h);
    }
  });

  it.each(desks)("puts Projects over the Readme's lower right, under its last line, and the Terminal under the Readme (%o)", (room) => {
    const { readme, projects, terminal } = opening(room);
    expect(projects.y).toBeGreaterThanOrEqual(readme.y + studioTextEnd(readme.type, readme.w - CHROME.w) + 12);
    expect(projects.y).toBeLessThan(readme.y + readme.h);
    expect(projects.x).toBeGreaterThan(readme.x);
    expect(projects.x + projects.w).toBeGreaterThan(readme.x + readme.w);
    // The Terminal's title stays in view at the left of Projects.
    expect(projects.x - terminal.x).toBeGreaterThanOrEqual(TERMINAL_IN_VIEW);
    expect(terminal.x).toBeLessThanOrEqual(readme.x);
    expect(terminal.y).toBeGreaterThan(readme.y + studioTextEnd(readme.type, readme.w - CHROME.w));
  });

  it("gives a 1280x800 screen the large type, each line of the Readme on one line, and the Terminal clear of Projects", () => {
    const { readme, projects, terminal } = opening(desks[0]);
    expect(readme.type).toBe("large");
    expect(readme.w).toBe(studioBody("large", 2000).w + CHROME.w);
    expect(projects).toMatchObject(OPENING.projects);
    expect(terminal).toMatchObject(OPENING.terminal);
    expect(terminal.x + terminal.w).toBeLessThanOrEqual(projects.x);
    expect(terminal.y).toBeGreaterThanOrEqual(readme.y + readme.h);
  });

  // Every desktop the composition takes, 768x520 and up, in 16px steps across and down to 1920x1200 (less the 46px menu bar).
  const sizes = Array.from({ length: (1920 - 768) / 16 + 1 }, (_, i) => 768 + 16 * i).flatMap((w) =>
    Array.from({ length: (1200 - 520) / 16 + 1 }, (_, j) => ({ w, h: 520 + 16 * j - 46 })),
  );

  it("gives the Terminal its title whole at every size: as wide as its bar needs, and its title clear of Projects", () => {
    for (const room of sizes) {
      const { projects, terminal } = opening(room);
      expect(terminal.w, `${room.w}x${room.h}`).toBeGreaterThanOrEqual(titleBarWidth("Terminal"));
      expect(projects.x - terminal.x, `${room.w}x${room.h}`).toBeGreaterThanOrEqual(TERMINAL_IN_VIEW);
      // Behind Projects, the Terminal is exactly as wide as its title bar needs, so the bar puts the title at its left, in view.
      if (terminal.x + terminal.w > projects.x) expect(terminal.w, `${room.w}x${room.h}`).toBe(titleBarWidth("Terminal"));
    }
  });

  it("puts the Terminal behind Projects at 768x520, its title in view", () => {
    const { projects, terminal } = opening(desks[3]);
    expect(terminal).toMatchObject({ x: 8, w: titleBarWidth("Terminal") });
    expect(projects.x).toBe(8 + TERMINAL_IN_VIEW);
  });

  it("gives the smallest desktop the compact type", () => {
    expect(opening(desks[3]).readme.type).toBe("compact");
  });

  it("grows Projects and the Terminal on a larger desktop, a third at most", () => {
    const { projects } = opening(desks[1]);
    expect(projects.w).toBeGreaterThan(OPENING.projects.w);
    const huge = opening({ w: 3840, h: 2114 });
    expect(huge.projects.w).toBe(Math.round(OPENING.projects.w * (4 / 3)));
  });
});

describe("a title bar", () => {
  it("needs the frame, the title's box and the three boxes: 234px for Terminal", () => {
    expect(titleBarWidth("Terminal")).toBe(234);
    expect(TERMINAL_IN_VIEW).toBe(136);
  });
});

/** A language's lead as the composition places it: its lines, its name left out. */
const lead = (locale: (typeof LOCALES)[number]) => plainText(studioReadme(locale)).split("\n").slice(1);

describe("the studio Readme's text", () => {
  it("keeps the window at least 54 characters of its type wide, and as wide as the longest line of either language's lead", () => {
    const longest = Math.max(STUDIO_MIN_CHARS, ...LOCALES.flatMap((locale) => lead(locale).map((line) => line.length)));
    expect(longest).toBe(55);
    expect(studioBody("large", 2000).w).toBe(Math.ceil(longest * STUDIO_TYPE.large.char) + 60 + 2);
    expect(studioBody("compact", 2000).w).toBe(Math.ceil(longest * STUDIO_TYPE.compact.char) + 60 + 2);
    expect(studioBody("large", 500).w).toBe(500);
  });

  it("holds the lead of either language: at every desktop size, Projects starts 12px under the line where each one's lead ends", () => {
    for (let w = 768; w <= 1920; w += 8) {
      for (let h = 474; h <= 1400; h += 20) {
        const { readme, projects } = opening({ w, h });
        const type = STUDIO_TYPE[readme.type];
        const fits = studioFits(readme.type, readme.w - CHROME.w);
        for (const locale of LOCALES) {
          const end = readme.y + 2 + TITLE_BAR + 2 + 20 + type.name + leadRows(lead(locale), fits) * type.line;
          expect(projects.y, `${locale} at ${w}x${h}`).toBeGreaterThanOrEqual(end + 12);
        }
      }
    }
  });

  it("takes the rows of the lead that takes the most: French's, where its longest line wraps and the English's doesn't", () => {
    const narrow = Math.ceil(50 * STUDIO_TYPE.large.char) + 60;
    expect(leadRows(lead("en"), studioFits("large", narrow))).toBe(5);
    expect(leadRows(lead("fr"), studioFits("large", narrow))).toBe(6);
    expect(studioTextEnd("large", narrow) - studioTextEnd("large", 2000)).toBe(STUDIO_TYPE.large.line);
  });

  it("wraps its lines at the spaces when the window is narrower than they are", () => {
    const wide = studioTextEnd("large", 2000);
    expect(studioTextEnd("large", 400)).toBeGreaterThan(wide);
    expect(studioTextEnd("compact", 2000)).toBeLessThan(wide);
  });
});
