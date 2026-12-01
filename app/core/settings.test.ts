import { readFileSync } from "node:fs";
import { act } from "@testing-library/react";
import { DEFAULT_SETTINGS, HEAD_SCRIPT, SETTINGS_KEY, applySettings, rehydrateSettings, sanitize, settingsAttributes, useSettings } from "./settings";

const root = () => document.documentElement;
const save = (state: unknown, version = 2) => localStorage.setItem(SETTINGS_KEY, JSON.stringify({ state, version }));

beforeEach(() => {
  localStorage.clear();
  for (const name of Object.keys(settingsAttributes(DEFAULT_SETTINGS))) root().removeAttribute(name);
});

test("the defaults are the full tube, with flicker off, sound on and the icons on their default layout", () => {
  expect(DEFAULT_SETTINGS).toEqual({ phosphor: "green", scanlines: true, glow: true, flicker: false, dither: true, sound: true, icons: null });
  expect(useSettings.getState()).toMatchObject(DEFAULT_SETTINGS);
});

test("the store does not read storage until it is told to", async () => {
  save({ phosphor: "amber", scanlines: false, glow: true, flicker: true, dither: false, sound: true });
  expect(useSettings.getState().phosphor).toBe("green");
  await act(async () => {
    await rehydrateSettings();
  });
  expect(useSettings.getState()).toMatchObject({ phosphor: "amber", scanlines: false, flicker: true, dither: false, sound: true });
});

test("a change is saved", () => {
  act(() => useSettings.getState().set("phosphor", "white"));
  expect(JSON.parse(localStorage.getItem(SETTINGS_KEY)!).state).toMatchObject({ phosphor: "white" });
});

test("a bad saved value falls back to its default", async () => {
  save({ phosphor: "purple", scanlines: "yes", glow: false });
  await act(async () => {
    await rehydrateSettings();
  });
  expect(useSettings.getState()).toMatchObject({ phosphor: "green", scanlines: true, glow: false });
  expect(sanitize(null)).toEqual({});
});

test("the head script sets the attributes the store would", () => {
  const saved = { phosphor: "amber", scanlines: false, glow: false, flicker: true, dither: false, sound: false, icons: null } as const;
  save(saved);
  new Function(HEAD_SCRIPT)();
  expect(root()).toHaveAttribute("data-phosphor", "amber");
  const expected = settingsAttributes(saved);
  for (const [name, value] of Object.entries(expected)) expect(root()).toHaveAttribute(name, value);
});

test("the head script leaves the page alone when nothing usable is saved", () => {
  new Function(HEAD_SCRIPT)();
  expect(root()).not.toHaveAttribute("data-phosphor");
  localStorage.setItem(SETTINGS_KEY, "{not json");
  expect(() => new Function(HEAD_SCRIPT)()).not.toThrow();
  save({ phosphor: "purple", glow: "x" });
  new Function(HEAD_SCRIPT)();
  expect(root()).not.toHaveAttribute("data-phosphor");
  expect(root()).not.toHaveAttribute("data-glow");
});

test("applySettings writes every attribute", () => {
  applySettings({ ...DEFAULT_SETTINGS, phosphor: "white", flicker: true });
  expect(root()).toHaveAttribute("data-phosphor", "white");
  expect(root()).toHaveAttribute("data-flicker", "true");
});

test("the head script ignores a saved version the store would drop, and reads version 1 as the store does", () => {
  save({ phosphor: "amber" }, 3);
  new Function(HEAD_SCRIPT)();
  expect(root()).not.toHaveAttribute("data-phosphor");
  save({ phosphor: "amber" }, 1);
  new Function(HEAD_SCRIPT)();
  expect(root()).toHaveAttribute("data-phosphor", "amber");
});

test("a version 1 state keeps every choice in it, gets the icons' default layout, and is saved again as version 2", async () => {
  save({ phosphor: "white", scanlines: false, glow: true, flicker: false, dither: false, sound: false }, 1);
  await act(async () => {
    await rehydrateSettings();
  });
  expect(useSettings.getState()).toMatchObject({ phosphor: "white", scanlines: false, dither: false, sound: false, icons: null });
  expect(JSON.parse(localStorage.getItem(SETTINGS_KEY)!)).toMatchObject({ version: 2, state: { phosphor: "white", sound: false } });
});

test("the icons' places are saved, and a layout that isn't one is dropped whole", async () => {
  const icons = { hd: { col: 0, row: 0 }, trash: { col: 2, row: 3 } };
  act(() => useSettings.getState().set("icons", icons));
  expect(JSON.parse(localStorage.getItem(SETTINGS_KEY)!).state.icons).toEqual(icons);
  expect(sanitize({ icons })).toEqual({ icons });
  expect(sanitize({ icons: null })).toEqual({ icons: null });
  // Two on one cell, a cell that isn't whole or is negative, far off any screen, or not a cell at all: none of it is a layout.
  for (const bad of [{ a: { col: 0, row: 0 }, b: { col: 0, row: 0 } }, { a: { col: 0.5, row: 0 } }, { a: { col: -1, row: 0 } }, { a: { col: 0, row: 999 } }, { a: "x" }, [], {}, "x"])
    expect(sanitize({ icons: bad }), JSON.stringify(bad)).toEqual({});
});

// The e2e runs React's production build, which logs nothing for an attribute mismatch, so the prop is checked in the source.
test("<html> is marked to differ between the server's markup and the client's", () => {
  expect(readFileSync("app/root.tsx", "utf8")).toMatch(/<html\b[^>]*suppressHydrationWarning/);
});

test("sound is saved, a saved off wins, and a state saved before it existed reads as on, the default", async () => {
  act(() => useSettings.getState().set("sound", false));
  expect(JSON.parse(localStorage.getItem(SETTINGS_KEY)!).state).toMatchObject({ sound: false });
  act(() => useSettings.setState({ sound: true }));
  save({ phosphor: "amber", scanlines: true, glow: true, flicker: false, dither: true, sound: false });
  await act(async () => {
    await rehydrateSettings();
  });
  expect(useSettings.getState().sound).toBe(false);
  act(() => useSettings.setState({ sound: true }));
  save({ phosphor: "amber", scanlines: true, glow: true, flicker: false, dither: true }, 1);
  await act(async () => {
    await rehydrateSettings();
  });
  expect(useSettings.getState().sound).toBe(true);
  act(() => useSettings.setState({ sound: false }));
  save({ sound: "yes" });
  await act(async () => {
    await rehydrateSettings();
  });
  expect(useSettings.getState().sound).toBe(false);
});

test("sound is no <html> attribute, and the head script leaves it alone", () => {
  expect(Object.keys(settingsAttributes({ ...DEFAULT_SETTINGS, sound: true }))).not.toContain("data-sound");
  save({ sound: true });
  new Function(HEAD_SCRIPT)();
  expect(root().getAttributeNames().some((name) => name.includes("sound"))).toBe(false);
});
