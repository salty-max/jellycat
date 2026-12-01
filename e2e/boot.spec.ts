import { expect, test } from "./fixtures";
import type { Page } from "@playwright/test";

// The boot animation (app/os/boot/, docs/boot-plan.md): the first load in a tab and every Restart. A phone has none. The other specs
// start as a later load in their tab (e2e/fixtures.ts), which plays no boot; these ask for it.


const layout = (page: Page) => page.locator("[data-layout]");
const fx = (page: Page) => page.locator(".boot-fx");
/** The phases the boot layer goes through, in order, from when it is added (the page records them). */
const watchPhases = (page: Page) =>
  page.addInitScript(() => {
    const seen: string[] = [];
    (window as unknown as { phases: string[] }).phases = seen;
    new MutationObserver(() => {
      const phase = document.querySelector(".boot-fx")?.getAttribute("data-boot");
      if (phase && seen.at(-1) !== phase) seen.push(phase);
    }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-boot"] });
  });
const phases = (page: Page) => page.evaluate(() => (window as unknown as { phases: string[] }).phases);

test.describe("the first load in a tab", () => {
  test.skip(({ isMobile }) => isMobile, "the boot is the desktop's");
  test.use({ boot: true, reducedMotion: "no-preference" });

  test("goes dark, warms up, logs, then the desktop, with no boot screen between", async ({ page }) => {
    await watchPhases(page);
    await page.clock.install({ time: new Date("2026-11-20T18:30:00") });
    await page.clock.pauseAt(new Date("2026-11-20T19:30:00"));
    await page.goto("/");
    // The first paint is the dark tube, and stays so until the page has hydrated and the boot's code is here.
    await expect(layout(page)).toHaveAttribute("data-layout", "boot");
    await page.waitForLoadState("networkidle");
    await page.clock.runFor(50);
    await expect(fx(page)).toHaveAttribute("data-boot", "dark");
    await page.clock.runFor(500);
    await expect(fx(page)).toHaveAttribute("data-boot", "on");
    await page.clock.runFor(700);
    await expect(fx(page)).toHaveAttribute("data-boot", "log");
    await expect(page.locator(".boot-log")).toContainText("Jelly-OS 1.0 tty1");
    // 1500 ms into the log (it runs 2164): `Starting up` is printed at 1714, so run to it.
    await page.clock.runFor(1500);
    await page.clock.runFor(300);
    await expect(page.locator(".boot-log")).toContainText("Starting up");
    // The log ends at 3124 ms and the desktop follows at once: no boot screen between.
    await page.clock.runFor(700);
    await expect(layout(page)).toHaveAttribute("data-layout", "desktop");
    await expect(fx(page)).toHaveCount(0);
    expect(await phases(page)).toEqual(["dark", "on", "log"]);
  });

  test("tells a screen reader the OS's name and none of the log", async ({ page }) => {
    await page.goto("/");
    await expect(fx(page)).toHaveAttribute("data-boot", /./);
    await expect(fx(page)).toHaveAttribute("aria-hidden", "true");
    await expect(page.getByRole("heading", { level: 1, name: "Jelly-OS 1.0" })).toHaveCount(1);
    expect(await fx(page).locator("a, button, input, [tabindex], [aria-live]").count()).toBe(0);
    await expect(page.locator('[aria-live]:not([aria-live="off"])')).toHaveCount(0);
  });

  test("a key skips it, at once", async ({ page }) => {
    await page.goto("/");
    await expect(fx(page)).toHaveAttribute("data-boot", /./);
    await page.keyboard.press("a");
    await expect(layout(page)).toHaveAttribute("data-layout", "desktop");
    await expect(fx(page)).toHaveCount(0);
  });

  test("a click skips it", async ({ page }) => {
    await page.goto("/");
    await expect(fx(page)).toHaveAttribute("data-boot", /./);
    await page.mouse.click(300, 300);
    await expect(layout(page)).toHaveAttribute("data-layout", "desktop");
    await expect(fx(page)).toHaveCount(0);
  });

  // When it plays, as app/os/boot/policy.ts reads the load (nothing is stored): each case a visitor can reach. Another site is a page
  // Playwright serves for an origin of its own.
  const ELSEWHERE = "https://elsewhere.test/";
  const elsewhere = (page: Page, site: string | undefined) =>
    page.route(ELSEWHERE, (route) => route.fulfill({ contentType: "text/html", body: `<a href="${site}/">Jellycat</a>` }));
  const plays = async (page: Page) => {
    await expect(fx(page)).toHaveAttribute("data-boot", /./);
    await page.keyboard.press("a");
    await expect(layout(page)).toHaveAttribute("data-layout", "desktop");
  };
  // A page restored from the back/forward cache would run nothing again and have no phases recorded (Playwright's Chrome may run
  // without the cache, and then Back is a load of type back_forward): none played either way.
  const playsNone = async (page: Page) => {
    await expect(layout(page)).toHaveAttribute("data-layout", "desktop", { timeout: 1500 });
    expect((await phases(page)) ?? []).toEqual([]);
  };

  test("stores nothing in the browser for it", async ({ page, context }) => {
    await page.goto("/");
    await plays(page);
    expect(await page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie])).toEqual([0, 0, ""]);
    expect(await context.cookies()).toEqual([]);
  });

  test("a full load of another of the site's pages, or the address typed again, in the same tab: none", async ({ page }) => {
    await page.goto("/");
    await plays(page);
    await watchPhases(page);
    await page.goto("/projects/hundo");
    await playsNone(page);
    await page.goto("/");
    await playsNone(page);
  });

  test("a new tab opened from the site: it plays there", async ({ page, context }) => {
    await page.goto("/");
    await plays(page);
    const [tab] = await Promise.all([context.waitForEvent("page"), page.evaluate(() => void window.open("/projects/hundo", "_blank", "noopener"))]);
    await plays(tab);
  });

  test("a link from another site, in a fresh tab: it plays", async ({ page, baseURL }) => {
    await elsewhere(page, baseURL);
    await page.goto(ELSEWHERE);
    await page.getByRole("link", { name: "Jellycat" }).click();
    await plays(page);
  });

  test("Back from another site: none", async ({ page, baseURL }) => {
    await page.goto("/");
    await plays(page);
    await elsewhere(page, baseURL);
    await page.goto(ELSEWHERE);
    await watchPhases(page);
    await page.goBack();
    await playsNone(page);
  });

  // The trade-off the user accepted (docs/boot-plan.md, When it plays): without storage the browser can't tell this from a first visit.
  test("a tab that left for another site and comes back by a link: it plays again", async ({ page, baseURL }) => {
    await page.goto("/");
    await plays(page);
    await elsewhere(page, baseURL);
    await page.goto(ELSEWHERE);
    await page.getByRole("link", { name: "Jellycat" }).click();
    await plays(page);
  });

  test("a reload in the same tab doesn't play it again", async ({ page }) => {
    await page.goto("/");
    await expect(fx(page)).toHaveAttribute("data-boot", /./);
    await watchPhases(page);
    await page.reload();
    await expect(layout(page)).toHaveAttribute("data-layout", "desktop", { timeout: 1500 });
    expect(await phases(page)).toEqual([]);
  });

  // What a visitor sees, in real Chrome and unthrottled: Lighthouse's own LCP is a throttled estimate (0.7 s here) that doesn't say it.
  // The first paint is the dark tube, so the first contentful paint is the log's first character and the largest is the desktop's
  // first big text; nothing is painted invisibly to look earlier. The bound is the boot (3.1 s from the hydrated page) and the
  // desktop's paint after it, with room for a slow runner: 4.5 s.
  test("paints its first text with the log and its largest with the desktop, within 4.5 s, and moves nothing", async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { lcp: { at: number; tag: string; inHidden: boolean }[]; fcp: number; shift: number };
      w.lcp = [];
      w.fcp = -1;
      w.shift = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const element = (entry as PerformanceEntry & { element: Element | null }).element;
          w.lcp.push({ at: entry.startTime, tag: element?.tagName ?? "", inHidden: !!element?.closest(".sr-only") });
        }
      }).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) if (entry.name === "first-contentful-paint") w.fcp = entry.startTime;
      }).observe({ type: "paint", buffered: true });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!entry.hadRecentInput) w.shift += entry.value;
      }).observe({ type: "layout-shift", buffered: true });
    });
    await page.goto("/");
    await expect(layout(page)).toHaveAttribute("data-layout", "desktop", { timeout: 10_000 });
    await page.waitForTimeout(300);
    const { lcp, fcp, shift } = await page.evaluate(() => {
      const w = window as unknown as { lcp: { at: number; tag: string; inHidden: boolean }[]; fcp: number; shift: number };
      return { lcp: w.lcp, fcp: w.fcp, shift: w.shift };
    });
    expect(lcp.length).toBeGreaterThan(0);
    expect(lcp.some((entry) => entry.inHidden)).toBe(false);
    expect(lcp[0]!.tag).toBe("DIV");
    expect(fcp).toBeGreaterThan(500);
    expect(lcp.at(-1)!.at).toBeLessThan(4500);
    expect(shift).toBe(0);
  });
});

test.describe("reduced motion", () => {
  test.skip(({ isMobile }) => isMobile, "the boot is the desktop's");
  test.use({ boot: true, reducedMotion: "reduce" });

  test("plays none of it: the dark tube, then the desktop", async ({ page }) => {
    await page.goto("/");
    await expect(layout(page)).toHaveAttribute("data-layout", "desktop");
    await expect(fx(page)).toHaveCount(0);
    expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);
  });

  test("Restart plays none of it either", async ({ page }) => {
    await page.goto("/");
    await expect(layout(page)).toHaveAttribute("data-layout", "desktop");
    await page.getByRole("menubar").getByRole("menuitem", { name: "Special", exact: true }).click();
    await page.getByRole("menuitem", { name: "Restart", exact: true }).click();
    await expect(layout(page)).toHaveAttribute("data-layout", "desktop");
    await expect(fx(page)).toHaveCount(0);
  });
});

test.describe("Restart", () => {
  test.skip(({ isMobile }) => isMobile, "the boot is the desktop's");
  test.use({ reducedMotion: "no-preference" });
  const restart = async (page: Page) => {
    await page.goto("/");
    await expect(layout(page)).toHaveAttribute("data-layout", "desktop");
    await page.getByRole("menubar").getByRole("menuitem", { name: "Special", exact: true }).click();
    await page.getByRole("menuitem", { name: "Restart", exact: true }).click();
  };

  test("closes the picture, goes dark, warms up, logs, and comes back to the desktop, windows closed", async ({ page }) => {
    await watchPhases(page);
    await restart(page);
    await expect(fx(page)).toHaveAttribute("data-boot", "off");
    await expect(layout(page)).toHaveAttribute("data-layout", "desktop");
    // Dark: the layout has swapped the desktop for the dark tube under the cover.
    await expect(layout(page)).toHaveAttribute("data-layout", "boot");
    await expect(layout(page)).toHaveAttribute("data-layout", "desktop", { timeout: 10_000 });
    await expect(fx(page)).toHaveCount(0);
    expect(await phases(page)).toEqual(["off", "dark", "on", "log"]);
    await expect(page.getByRole("dialog", { name: "Readme" })).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(1);
  });

  test("a key skips it", async ({ page }) => {
    await restart(page);
    await expect(fx(page)).toHaveAttribute("data-boot", /./);
    await page.keyboard.press("Space");
    await expect(layout(page)).toHaveAttribute("data-layout", "desktop");
    await expect(fx(page)).toHaveCount(0);
    // Skipped while the picture was still closing: the desktop starts afresh, the Readme open, the menu not reopened.
    await expect(page.getByRole("dialog", { name: "Readme" })).toBeVisible();
    await expect(page.getByRole("menuitem", { name: "Restart", exact: true })).toHaveCount(0);
  });

  test("from the shut-down screen too", async ({ page }) => {
    await page.goto("/");
    await expect(layout(page)).toHaveAttribute("data-layout", "desktop");
    await page.getByRole("menubar").getByRole("menuitem", { name: "Special", exact: true }).click();
    await page.getByRole("menuitem", { name: "Shut Down...", exact: true }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Shut Down" }).click();
    await expect(layout(page)).toHaveAttribute("data-layout", "off");
    await page.getByRole("button", { name: /shut down/i }).click();
    await expect(fx(page)).toHaveAttribute("data-boot", "off");
    await expect(layout(page)).toHaveAttribute("data-layout", "off");
    await expect(layout(page)).toHaveAttribute("data-layout", "desktop", { timeout: 10_000 });
  });
});

test("a phone has none", async ({ page, isMobile }) => {
  test.skip(!isMobile, "the phone's page");
  await page.goto("/");
  await expect(layout(page)).toHaveAttribute("data-layout", "phone");
  expect(await page.evaluate(() => performance.getEntriesByType("resource").filter((r) => r.name.includes("boot-sequence")).length)).toBe(0);
});
