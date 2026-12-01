import type { Page } from "@playwright/test";
import { SETTINGS_KEY, SETTINGS_VERSION } from "../app/core/settings";

// The sound's side of a page, for the specs that watch it (sound.spec.ts) or keep it out (viewer.spec.ts's timing test).

/** Counts the AudioContexts the page makes, before any of its code runs; `audioContexts` reads the count. */
export async function countAudioContexts(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { audioContexts: number; AudioContext: typeof AudioContext };
    w.audioContexts = 0;
    const Original = w.AudioContext;
    w.AudioContext = class extends Original {
      constructor(...args: ConstructorParameters<typeof AudioContext>) {
        super(...args);
        w.audioContexts++;
      }
    };
  });
}

export const audioContexts = (page: Page) => page.evaluate(() => (window as unknown as { audioContexts: number }).audioContexts);

/** Sound saved off before the page's code runs, in the store's own shape, as a visitor's choice is. */
export const saveSoundOff = (page: Page) =>
  page.addInitScript(({ key, version }) => localStorage.setItem(key, JSON.stringify({ state: { sound: false }, version })), { key: SETTINGS_KEY, version: SETTINGS_VERSION });
