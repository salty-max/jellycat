import { describe, expect, it } from "vitest";

import { plainText, studioReadme } from "../../../core/studio";
import { LOCALES } from "../../../i18n/locale";
import { cascade, centered, CHROME, clampPosition, leadRows, clampSize, ICON_COLUMN, MIN_SIZE, opening, STUDIO_TYPE, studioBody, studioFits, TITLE_BAR, zoomRect } from "./geometry";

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
  // A 1280x800 screen, a 1600x1000 one, a 1024x768 one, a 768x1024 tablet and the smallest the desktop takes (768x520), less the menu bar.
  const desks = [
    { w: 1280, h: 754 },
    { w: 1600, h: 954 },
    { w: 1024, h: 722 },
    { w: 768, h: 978 },
    { w: 768, h: 474 },
  ];
  // Every desktop the desktop takes, 768x520 and up, in 16px steps across and down to 1920x1200 (less the 46px menu bar).
  const sizes = Array.from({ length: (1920 - 768) / 16 + 1 }, (_, i) => 768 + 16 * i).flatMap((w) =>
    Array.from({ length: (1200 - 520) / 16 + 1 }, (_, j) => ({ w, h: 520 + 16 * j - 46 })),
  );

  it("keeps the Readme on the desktop, clear of the icon column, at least the minimum size, at every size", () => {
    for (const room of sizes) {
      const at = opening(room);
      const where = `${room.w}x${room.h}`;
      expect(at.x, where).toBeGreaterThanOrEqual(8);
      expect(at.y, where).toBeGreaterThanOrEqual(8);
      expect(at.x + at.w, where).toBeLessThanOrEqual(room.w - ICON_COLUMN - 8);
      expect(at.y + at.h, where).toBeLessThanOrEqual(room.h - 8);
      expect(at.w, where).toBeGreaterThanOrEqual(MIN_SIZE.w);
      expect(at.h, where).toBeGreaterThanOrEqual(MIN_SIZE.h);
    }
  });

  it.each(desks)("centres the Readme across the room left of the icons, as tall as the desktop less the same margin above and below (%o)", (room) => {
    const at = opening(room);
    const left = at.x;
    const right = room.w - ICON_COLUMN - (at.x + at.w);
    expect(Math.abs(left - right)).toBeLessThanOrEqual(1);
    expect(room.h - (at.y + at.h)).toBe(at.y);
  });

  it("gives a 1280x800 screen the large type, each line of the lead on one line, and the paper under it to the desktop's foot", () => {
    const at = opening(desks[0]);
    expect(at.type).toBe("large");
    expect(at.w).toBe(studioBody("large", 2000).w + CHROME.w);
    expect(at).toMatchObject({ y: 53, h: 754 - 2 * 53 });
  });

  it("gives the smallest desktop the compact type, from the top margin", () => {
    const at = opening(desks[4]);
    expect(at.type).toBe("compact");
    expect(at.y).toBe(22);
  });

  it("gives a tablet held upright (768x1024) the compact type: the large one's lead doesn't fit across", () => {
    expect(opening(desks[3]).type).toBe("compact");
  });

  it("keeps clear of the icons' second column where their default layout takes two", () => {
    // 1280x800: six rows, Contact in the second column; the large type still fits left of it.
    const wide = opening(desks[0], 2);
    expect(wide).toMatchObject({ type: "large", x: Math.round((1280 - 2 * ICON_COLUMN - wide.w) / 2) });
    // 768x520: four rows; the compact type, as wide as the room, its lines wrapped.
    const small = opening(desks[4], 2);
    expect(small).toMatchObject({ type: "compact", x: 8, w: 768 - 2 * ICON_COLUMN - 16 });
    // 1024x768: the large type's lead no longer fits across, so the compact one.
    expect(opening(desks[2], 2).type).toBe("compact");
  });
});

/** A language's lead as the Readme draws it: its lines, its name left out. */
const lead = (locale: (typeof LOCALES)[number]) => plainText(studioReadme(locale)).split("\n").slice(1);

describe("the studio Readme's text", () => {
  it("makes the window as wide as the longest line of either language's lead", () => {
    const longest = Math.max(...LOCALES.flatMap((locale) => lead(locale).map((line) => line.length)));
    expect(longest).toBe(55);
    expect(studioBody("large", 2000).w).toBe(Math.ceil(longest * STUDIO_TYPE.large.char) + 60 + 2);
    expect(studioBody("compact", 2000).w).toBe(Math.ceil(longest * STUDIO_TYPE.compact.char) + 60 + 2);
    expect(studioBody("large", 500).w).toBe(500);
  });

  it("is as tall as the lead that takes the most lines: French's, where its longest line wraps and the English's doesn't", () => {
    const narrow = Math.ceil(50 * STUDIO_TYPE.large.char) + 60;
    expect(leadRows(lead("en"), studioFits("large", narrow))).toBe(5);
    expect(leadRows(lead("fr"), studioFits("large", narrow))).toBe(6);
    expect(studioBody("large", narrow).h - studioBody("large", 2000).h).toBe(STUDIO_TYPE.large.line);
  });

  it("holds the lead of either language: the Readme opens at least as tall as its lead and the band under it", () => {
    for (let w = 768; w <= 1920; w += 8) {
      for (let h = 474; h <= 1400; h += 20) {
        const at = opening({ w, h });
        const type = STUDIO_TYPE[at.type];
        const fits = studioFits(at.type, at.w - CHROME.w);
        for (const locale of LOCALES) {
          const end = 2 + TITLE_BAR + 2 + 20 + type.name + leadRows(lead(locale), fits) * type.line;
          if (h - 16 >= end) expect(at.h, `${locale} at ${w}x${h}`).toBeGreaterThanOrEqual(end);
        }
      }
    }
  });
});
