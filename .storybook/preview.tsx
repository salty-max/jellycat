import type { Preview } from "@storybook/react-vite";
import "@fontsource/vt323";
import "../app/app.css";
import { BrandMarkSprite } from "../app/brand/mark";
import { LocaleContext, isLocale } from "../app/i18n/locale";

// axe runs on every story and fails it, and with it the Vitest run, on a violation.
const preview: Preview = {
  parameters: { a11y: { test: "error" } },
  globalTypes: {
    phosphor: {
      description: "Phosphor colour",
      toolbar: { title: "Phosphor", items: ["green", "amber", "white"], dynamicTitle: true },
    },
    locale: {
      description: "Language",
      toolbar: { title: "Language", items: ["en", "fr"], dynamicTitle: true },
    },
  },
  initialGlobals: { phosphor: "green", locale: "en" },
  decorators: [
    (Story, context) => {
      document.documentElement.dataset.phosphor = String(context.globals.phosphor ?? "green");
      // The language, as the root provides it (app/root.tsx): the words and the page's lang.
      const locale = isLocale(context.globals.locale) ? context.globals.locale : "en";
      document.documentElement.lang = locale;
      // The cat is drawn from the sprite the root layout holds: a story needs its own.
      return (
        <LocaleContext value={locale}>
          <BrandMarkSprite />
          <Story />
        </LocaleContext>
      );
    },
  ],
};

export default preview;
