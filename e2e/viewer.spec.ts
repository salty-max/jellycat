import { expect, test } from "./fixtures";
import type { Page } from "@playwright/test";
import { audioContexts, countAudioContexts, saveSoundOff } from "./audio";

// The screenshot viewer: a window on the desktop (app/os/viewer), a modal dialog on the phone (app/os/phone/viewer-dialog.tsx).
const shotCount = (page: Page) => page.getByRole("dialog", { name: "Hundo Screenshots" }).getByRole("status");

test("viewer: a picture opens the phone's dialog at it; the buttons, the arrows and a swipe step; Esc and Close give the focus back", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "the phone's dialog");
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/projects/hundo");
  await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "phone");
  const pictures = page.getByRole("region", { name: /Screenshots/ }).getByRole("button");
  await expect(pictures).toHaveCount(3);

  await pictures.nth(1).tap();
  const viewer = page.getByRole("dialog", { name: "Hundo Screenshots" });
  await expect(shotCount(page)).toHaveText("2 of 3");
  await expect(viewer.getByRole("img")).toHaveJSProperty("complete", true);
  // The page behind is inert and doesn't scroll; the dialog carries its own CRT layer, and the page's is hidden under it.
  await expect(page.locator("html")).toHaveCSS("overflow", "hidden");
  await expect(viewer.locator(".crt-overlay")).toBeAttached();
  await expect(page.locator(".ph-crt.crt-overlay")).toBeHidden();
  await expect(viewer.getByRole("button", { name: "Close" })).toBeFocused();

  await viewer.getByRole("button", { name: "Next" }).tap();
  await expect(shotCount(page)).toHaveText("3 of 3");
  await expect(viewer.getByRole("button", { name: "Next" })).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("ArrowLeft");
  await expect(shotCount(page)).toHaveText("2 of 3");
  await viewer.getByRole("button", { name: "Previous" }).tap();
  await expect(shotCount(page)).toHaveText("1 of 3");
  await expect(viewer.getByRole("button", { name: "Previous" })).toHaveAttribute("aria-disabled", "true");

  // A swipe to the left: the next picture.
  const box = (await viewer.locator(".dlg-box").boundingBox())!;
  const y = box.y + box.height / 2;
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", x: number) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  await touch("touchStart", box.x + box.width * 0.8);
  for (const at of [0.65, 0.5, 0.35, 0.2]) await touch("touchMove", box.x + box.width * at);
  await touch("touchEnd", 0);
  await expect(shotCount(page)).toHaveText("2 of 3");

  // Esc, the real key: the browser closes the dialog (Android's back gesture goes the same way, through its close watcher).
  await page.keyboard.press("Escape");
  await expect(viewer).toHaveCount(0);
  await expect(pictures.nth(1)).toBeFocused();
  await expect(page.locator("html")).not.toHaveCSS("overflow", "hidden");
  await expect(page.locator(".ph-crt.crt-overlay")).toBeVisible();

  await pictures.nth(2).tap();
  await expect(shotCount(page)).toHaveText("3 of 3");
  await viewer.getByRole("button", { name: "Close" }).tap();
  await expect(viewer).toHaveCount(0);
  await expect(pictures.nth(2)).toBeFocused();
  expect(errors).toEqual([]);
});

test("viewer: Next shows the next picture at once: on the frame after the tap it is complete and already decoded", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "the phone's dialog");
  // Sound kept out of a timing test. On by default, it makes an audio context on the opening tap and plays the open cue: one note,
  // about 5 ms of main thread at this throttle (16 ms at most), which lands in the timed frame when a runner's audio starts late (main's
  // CI did so once, 1 Dec 2026: 16.9 ms against a 19 ms control). What this times is the decode ahead, not the sound. Saved off, as a
  // visitor's choice is, and checked below: no context is made.
  await saveSoundOff(page);
  await countAudioContexts(page);
  await page.goto("/projects/hundo");
  await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "phone");
  await page.getByRole("region", { name: /Screenshots/ }).getByRole("button").nth(1).tap();
  const viewer = page.getByRole("dialog", { name: "Hundo Screenshots" });
  // The neighbour is decoded ahead: the box says so.
  await expect(viewer.locator(".dlg-box")).toHaveAttribute("data-ahead", "2");
  // A slower CPU, so a decode still to do is long enough to tell from one that is done.
  await (await page.context().newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: 6 });
  await viewer.getByRole("button", { name: "Next" }).tap();
  const stepped = await viewer.getByRole("img").evaluate(
    (img: HTMLImageElement) =>
      new Promise<{ complete: boolean; width: number; src: string; decode: number; control: number }>((resolve) =>
        requestAnimationFrame(async () => {
          // Read before the decode, which only settles once the image has loaded.
          const seen = { complete: img.complete, width: img.naturalWidth, src: img.currentSrc };
          const start = performance.now();
          await img.decode();
          const decode = performance.now() - start;
          // The control, on this runner, in this page, at this throttle: the same picture in a new image that nothing decoded ahead.
          // Cache-busted, so it is fetched again, and loaded before the timing starts: what is timed is the decode alone, not the network.
          const fresh = new Image();
          const loaded = new Promise((done) => ((fresh.onload = done), (fresh.onerror = done)));
          fresh.src = `${seen.src}?control=${Math.random()}`;
          await loaded;
          const control = performance.now();
          await fresh.decode();
          resolve({ ...seen, decode, control: performance.now() - control });
        }),
      ),
  );
  expect(stepped.src).toMatch(/\/screenshots\/hundo\/.*phone.*\.(avif|webp)$/);
  expect(stepped.complete).toBe(true);
  expect(stepped.width).toBeGreaterThan(0);
  // A decode with nothing left to do settles at once; the same picture undecoded takes the full decode. Compared on the same runner, so a slow one slows both: the stepped picture takes under half of the control's time.
  expect(stepped.control).toBeGreaterThan(0);
  expect(stepped.decode).toBeLessThan(stepped.control / 2);
  await expect(shotCount(page)).toHaveText("3 of 3");
  // Nothing of the sound ran: the taps made no audio context.
  expect(await audioContexts(page)).toBe(0);
});

test("viewer: back in the browser with the viewer open leaves the page, and the next page scrolls", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "the phone's dialog");
  await page.goto("/");
  await page.getByRole("link", { name: "Hundo", exact: true }).tap();
  await expect(page).toHaveURL("/projects/hundo");
  await page.getByRole("region", { name: /Screenshots/ }).getByRole("button").first().tap();
  await expect(page.getByRole("dialog", { name: "Hundo Screenshots" })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator("html")).not.toHaveCSS("overflow", "hidden");
});

test("viewer: the Info window's View opens the viewer window, the arrows step, Esc closes it", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "the desktop's window");
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/projects/hundo");
  await expect(page.locator("[data-layout]")).toHaveAttribute("data-layout", "desktop");
  const infoWindow = page.getByRole("dialog", { name: "Hundo Info" });
  await infoWindow.getByRole("button", { name: "View" }).click();

  const viewer = page.getByRole("dialog", { name: "Hundo Screenshots" });
  await expect(viewer.getByText("1 of 3")).toBeVisible();
  const picture = viewer.getByRole("img");
  await expect(picture).toHaveJSProperty("complete", true);
  await expect(viewer.getByRole("button", { name: "Previous picture" })).toBeDisabled();
  await page.keyboard.press("ArrowRight");
  await expect(viewer.getByText("2 of 3")).toBeVisible();
  await viewer.getByRole("button", { name: "Next picture" }).click();
  await expect(viewer.getByText("3 of 3")).toBeVisible();
  await expect(viewer.getByRole("button", { name: "Next picture" })).toBeDisabled();
  await page.keyboard.press("ArrowLeft");
  await expect(viewer.getByText("2 of 3")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(viewer).toHaveCount(0);
  expect(errors).toEqual([]);
});
