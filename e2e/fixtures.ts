import { expect, test as base } from "@playwright/test";

// A page's first load in a tab plays the boot animation (about 3.8 s: app/os/boot/), which would make every spec wait for it before the
// desktop shows. So a test starts as a later load in its tab does: the page first opens one of the site's files (robots.txt, the
// smallest), so the test's own first load is the site's second entry in the tab and plays none (app/os/boot/policy.ts). A test that
// wants the boot asks for it: `test.use({ boot: true })`. Restart plays it either way. A page a test opens itself
// (`context.newPage()`) starts a tab of its own: its first load plays the boot, which takes the first key or click.
export const test = base.extend<{ boot: boolean }>({
  boot: [false, { option: true }],
  page: async ({ page, boot }, provide) => {
    if (!boot) await page.goto("/robots.txt");
    await provide(page);
  },
});

export { expect };
