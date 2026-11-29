import { expect, test } from "./fixtures";
import type { Page } from "@playwright/test";

// The boot animation (app/os/boot/, docs/boot-plan.md): the first load in a tab and every Restart. A phone has none. The other specs
// start as a later load in their tab (e2e/fixtures.ts) and skip the wait; these ask for the boot.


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

  test("goes dark, warms up, logs, shows the boot screen, then the desktop", async ({ page }) => {
    await watchPhases(page);
    await page.clock.install({ time: new Date("2026-11-20T18:30:00") });
    await page.clock.pauseAt(new Date("2026-11-20T19:30:00"));
    await page.goto("/");
    // The prerendered boot screen is the first frame, and stays until the page has hydrated and the boot's code is here.
    await expect(layout(page)).toHaveAttribute("data-layout", "boot");
    await page.waitForLoadState("networkidle");
    await page.clock.runFor(50);
    await expect(fx(page)).toHaveAttribute("data-boot", "dark");
    await page.clock.runFor(500);
    await expect(fx(page)).toHaveAttribute("data-boot", "on");
    await page.clock.runFor(700);
    await expect(fx(page)).toHaveAttribute("data-boot", "log");
    await expect(page.locator(".boot-log")).toContainText("Jelly-OS 1.0 tty1");
    // 1500 ms into the log (it runs 2158): `Starting up` is printed at 1708, so run to it.
    await page.clock.runFor(1500);
    await page.clock.runFor(300);
    await expect(page.locator(".boot-log")).toContainText("Starting up");
    await page.clock.runFor(700);
    await expect(fx(page)).toHaveAttribute("data-boot", "still");
    await expect(layout(page)).toHaveAttribute("data-layout", "boot");
    await page.clock.runFor(500);
    await expect(layout(page)).toHaveAttribute("data-layout", "desktop");
    await expect(fx(page)).toHaveCount(0);
    expect(await phases(page)).toEqual(["dark", "on", "log", "still"]);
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

  test("a reload in the same tab doesn't play it again", async ({ page }) => {
    await page.goto("/");
    await expect(fx(page)).toHaveAttribute("data-boot", /./);
    await page.reload();
    await expect(layout(page)).toHaveAttribute("data-layout", "boot");
    await expect(layout(page)).toHaveAttribute("data-layout", "desktop");
    await expect(fx(page)).toHaveCount(0);
  });

  test("keeps the boot screen's text the largest contentful paint, and moves nothing", async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { lcp: { tag: string; text: string }[]; shift: number };
      w.lcp = [];
      w.shift = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const element = (entry as PerformanceEntry & { element: Element | null }).element;
          w.lcp.push({ tag: element?.tagName ?? "", text: element?.textContent?.slice(0, 20) ?? "" });
        }
      }).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!entry.hadRecentInput) w.shift += entry.value;
      }).observe({ type: "layout-shift", buffered: true });
    });
    await page.goto("/");
    await expect(fx(page)).toHaveAttribute("data-boot", "still", { timeout: 10_000 });
    await expect(layout(page)).toHaveAttribute("data-layout", "desktop");
    const { lcp, shift } = await page.evaluate(() => {
      const w = window as unknown as { lcp: { tag: string; text: string }[]; shift: number };
      return { lcp: w.lcp, shift: w.shift };
    });
    expect(lcp.at(-1)).toEqual({ tag: "H1", text: "Jelly-OS 1.0" });
    expect(shift).toBe(0);
  });
});

test.describe("reduced motion", () => {
  test.skip(({ isMobile }) => isMobile, "the boot is the desktop's");
  test.use({ boot: true, reducedMotion: "reduce" });

  test("plays none of it: the boot screen, then the desktop", async ({ page }) => {
    await page.goto("/");
    await expect(layout(page)).toHaveAttribute("data-layout", "desktop");
    await expect(fx(page)).toHaveCount(0);
    expect(await page.evaluate(() => sessionStorage.getItem("jelly-os:booted"))).toBeNull();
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
    // Dark: the layout has swapped the desktop for the boot screen under the cover.
    await expect(layout(page)).toHaveAttribute("data-layout", "boot");
    await expect(layout(page)).toHaveAttribute("data-layout", "desktop", { timeout: 10_000 });
    await expect(fx(page)).toHaveCount(0);
    expect(await phases(page)).toEqual(["off", "dark", "on", "log", "still"]);
    await expect(page.getByRole("dialog", { name: "Projects" })).toBeVisible();
  });

  test("a key skips it", async ({ page }) => {
    await restart(page);
    await expect(fx(page)).toHaveAttribute("data-boot", /./);
    await page.keyboard.press("Space");
    await expect(layout(page)).toHaveAttribute("data-layout", "desktop");
    await expect(fx(page)).toHaveCount(0);
    // Skipped while the picture was still closing: the desktop starts afresh, Projects open, the menu not reopened.
    await expect(page.getByRole("dialog", { name: "Projects" })).toBeVisible();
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
