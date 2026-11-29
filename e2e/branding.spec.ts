import sharp from "sharp";
import { expect, test } from "@playwright/test";
import { BRAND_MARK, brandSvg } from "../app/brand/art";
import { DEFAULT_SETTINGS, SETTINGS_KEY, SETTINGS_VERSION } from "../app/core/settings";

test("the generated browser icons are served as assets and named in the head", async ({ request }) => {
  const html = await (await request.get("/")).text();
  for (const path of ["/brand/favicon.svg", "/favicon.ico", "/apple-touch-icon.png", "/site.webmanifest"]) {
    expect(html).toContain(`href="${path}"`);
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    expect(response.headers()["content-type"], path).not.toContain("text/html");
  }
  const svg = await (await request.get("/brand/favicon.svg")).text();
  expect(svg).toContain(BRAND_MARK.foreground);
});

const rgbToHex = (rgb: string) => rgb.replace(/^rgb\((\d+), (\d+), (\d+)\)$/, (_m, r, g, b) => `#${[r, g, b].map((n) => Number(n).toString(16).padStart(2, "0")).join("")}`);

for (const [phosphor, fg, bg] of [
  ["green", "rgb(51, 255, 102)", "rgb(3, 18, 8)"],
  ["amber", "rgb(255, 176, 0)", "rgb(20, 11, 0)"],
  ["white", "rgb(232, 238, 248)", "rgb(11, 13, 18)"],
] as const) {
  test(`the approved mark follows the ${phosphor} screen`, async ({ page, isMobile }, info) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript(({ key, version, state }) => localStorage.setItem(key, JSON.stringify({ version, state })), { key: SETTINGS_KEY, version: SETTINGS_VERSION, state: { ...DEFAULT_SETTINGS, phosphor } });
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-phosphor", phosphor);
    const mark = page.locator('[data-brand-mark="jellycat"]:visible').first();
    await expect(mark).toBeVisible();
    await expect(mark).toHaveAttribute("viewBox", BRAND_MARK.viewBox);
    // `fg` and `bg` are the phosphor and the tube's black. On the desktop the first mark is the menu bar's, on its paper (docs/design.md
    // Icons): drawn the other way round, its lines in the black and its counters in the phosphor. On the phone it is the header's, on the tube.
    const [lines, counters] = isMobile ? [fg, bg] : [bg, fg];
    await expect(mark.locator("use").nth(0)).toHaveCSS("fill", counters);
    await expect(mark.locator("use").nth(1)).toHaveCSS("fill", lines);
    // The pixels the screen shows are the pixels the shared art draws: the same mark, as a plain image of brandSvg over the same spot.
    const box = (await mark.boundingBox())!;
    const clip = { x: box.x, y: box.y, width: box.width, height: box.height };
    await page.evaluate(() => document.fonts.ready);
    // (settled: two shots in a row alike, so a screen still warming up isn't what is compared)
    let shown = await page.screenshot({ clip, scale: "css" });
    for (let i = 0; i < 20; i++) {
      await page.waitForTimeout(100);
      const next = await page.screenshot({ clip, scale: "css" });
      if (next.equals(shown)) break;
      shown = next;
    }
    const expected = brandSvg({ ink: rgbToHex(lines), counter: rgbToHex(counters), width: box.width, height: box.height }).replace("<svg ", '<svg shape-rendering="crispEdges" preserveAspectRatio="xMidYMid meet" ');
    await mark.evaluate((el, svg) => {
      const img = document.createElement("img");
      img.src = `data:image/svg+xml;base64,${btoa(svg)}`;
      img.setAttribute("style", "display:block;flex:none");
      img.width = el.getBoundingClientRect().width;
      img.height = el.getBoundingClientRect().height;
      el.replaceWith(img);
    }, expected);
    await page.waitForFunction(() => [...document.images].every((i) => i.complete));
    const drawn = await page.screenshot({ clip, scale: "css" });
    // (a channel may round one step apart between an inline svg and an image of it; any real difference is far more)
    const [a, b] = await Promise.all([shown, drawn].map((png) => sharp(png).raw().toBuffer()));
    expect(a.length).toBe(b.length);
    const worst = a.reduce((max, v, i) => Math.max(max, Math.abs(v - b[i]!)), 0);
    expect(worst, "the mark on screen differs from brandSvg's drawing").toBeLessThanOrEqual(2);
    await page.screenshot({ path: info.outputPath(`branding-${phosphor}.png`), scale: "css" });
  });
}
