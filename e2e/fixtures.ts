import { expect, test as base } from "@playwright/test";

// A page's first load in a tab plays the boot animation (about 3.8 s: app/os/boot/), which would make every spec wait for it before the
// desktop shows. So a test starts as a later load in its tab does, with the tab already claimed (app/os/boot/policy.ts), unless it asks
// for the boot: `test.use({ boot: true })`. Restart plays it either way.
export const BOOTED_KEY = "jelly-os:booted";

export const test = base.extend<{ boot: boolean }>({
  boot: [false, { option: true }],
  context: async ({ context, boot }, provide) => {
    if (!boot) {
      await context.addInitScript((key) => {
        try {
          sessionStorage.setItem(key, "1");
        } catch {
          // about:blank and the like have none.
        }
      }, BOOTED_KEY);
    }
    await provide(context);
  },
});

export { expect };
