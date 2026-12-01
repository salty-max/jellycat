import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import react from "@vitejs/plugin-react";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";
import { buildDefine } from "./scripts/build-facts";

// The build's facts (app/core/build.ts), as the build writes them: uname -v and the credits read them in the tests and the stories too.
const define = buildDefine(import.meta.dirname);

const PHOSPHORS = ["green", "amber", "white"] as const;

// Each story runs in the system Chrome, once per phosphor, and once more in French on the green one, and axe fails the run
// (preview.tsx sets parameters.a11y.test to "error").
const storyProject = (phosphor: (typeof PHOSPHORS)[number], locale: "en" | "fr" = "en") => ({
  extends: false as const,
  define,
  // Named here so Vite never finds them mid-run and reloads the page under a test.
  optimizeDeps: { include: ["zustand", "zustand/middleware", "@testing-library/react", "@base-ui/react/alert-dialog", "@base-ui/react/menu", "@base-ui/react/menubar", "@base-ui/react/checkbox", "@base-ui/react/radio", "@base-ui/react/radio-group", "react-router"] },
  plugins: [react(), storybookTest({ configDir: ".storybook", initialGlobals: { phosphor, locale } })],
  test: {
    name: locale === "fr" ? "stories:fr" : `stories:${phosphor}`,
    setupFiles: ["./app/test-setup-stories.ts"],
    browser: { enabled: true, headless: true, provider: playwright({ launchOptions: { channel: "chrome" } }), instances: [{ browser: "chromium" as const }] },
  },
});

export default defineConfig({
  test: {
    projects: [
      {
        // Tests don't load vite.config.ts: React Router's plugin builds the whole app and doesn't run under Vitest, so components are
        // tested with the plain React plugin.
        plugins: [react()],
        define,
        test: {
          name: "unit",
          environment: "jsdom",
          globals: true,
          // The Lab's tests run the real module, so the unit tests fetch it first (scripts/gero-assets.mjs, once a run); stories draw
          // the Lab from props and don't need it.
          globalSetup: ["./scripts/gero-assets.mjs"],
          setupFiles: ["./app/test-setup.ts"],
          include: ["app/**/*.test.{ts,tsx}", "scripts/**/*.test.ts"],
        },
      },
      ...PHOSPHORS.map((phosphor) => storyProject(phosphor)),
      storyProject("green", "fr"),
    ],
  },
});
