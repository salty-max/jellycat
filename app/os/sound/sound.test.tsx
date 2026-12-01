import { readFileSync } from "node:fs";
import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { CUES, CUE_NAMES, type Cue } from "./cues";
import { installFakeAudio } from "./fake-audio";

// The module keeps the engine it loaded, so each test starts from a fresh copy of the sound code and of the settings it reads.
async function fresh() {
  vi.resetModules();
  const settings = await import("../../core/settings");
  const sound = await import("./sound");
  function Gesture() {
    sound.useSoundGesture();
    return null;
  }
  return { settings, sound, Gesture };
}
// No fixed sleeps. What the fake context does after a call (resume, suspend) settles in microtasks, so `settle` runs those out; what
// needs the sound chunk (a cue scheduled once it is fetched) is waited for by its result, `vi.waitFor`, polling for up to 4 s (the
// default is 1 s, and a test's own limit is 5 s), however slow a busy machine is. A "nothing happened" check needs no wait: nothing
// here can make a context but a gesture, synchronously.
const WAIT = { timeout: 4000 };
const settle = () =>
  act(async () => {
    for (let turn = 0; turn < 10; turn++) await Promise.resolve();
  });
const running = () => vi.waitFor(() => expect(audio.contexts[0]?.state).toBe("running"), WAIT);
const notes = (cue: Cue) => CUES[cue].map((note) => note.freq);
const played = () => audio.played.map((note) => note.freq);

let audio: ReturnType<typeof installFakeAudio>;
beforeEach(() => void (audio = installFakeAudio()));
// The sound chunk's fetches settle before the next test: with sound on by default, a test that draws the hook starts one and doesn't wait
// for it, and one still in flight would land in the next test's module mock, which a count of the chunk's fetches would take for its own
// (the first-commit test below saw it once, in a full check under load).
afterEach(async () => {
  await vi.dynamicImportSettled();
  audio.restore();
});

/** Counts the sound chunk's fetches from here on, with every fetch already in flight settled first, so none of them is counted. */
async function countChunkFetches() {
  await vi.dynamicImportSettled();
  vi.resetModules();
  let fetched = 0;
  vi.doMock("./synth", async (importOriginal) => {
    fetched++;
    return importOriginal();
  });
  return { fetched: () => fetched, done: () => vi.doUnmock("./synth") };
}

describe("a count of the sound chunk's fetches", () => {
  // First in the file, so the fetch the hook begins is the chunk's first, and still in flight when the count starts.
  test("starts once the fetches in flight have settled: one begun just before is not counted", async () => {
    const { settings, Gesture } = await fresh();
    settings.useSettings.setState({ sound: true });
    render(<Gesture />);
    const chunk = await countChunkFetches();
    // The next import resolves the queued mock: a fetch still in flight would meet it from here, the likely way the first-commit
    // test once counted 1. Then every fetch is waited for, so one that met the mock has been counted before the count is read.
    await import("../../core/settings");
    await vi.dynamicImportSettled();
    chunk.done();
    expect(chunk.fetched()).toBe(0);
  });
});

describe("a page that never gets a click or a key", () => {
  test("makes no audio context at load, with sound on (the default) or saved off", async () => {
    const { settings, Gesture } = await fresh();
    expect(settings.useSettings.getState().sound).toBe(true);
    const view = render(<Gesture />);
    await settle();
    expect(audio.contexts).toHaveLength(0);
    act(() => settings.useSettings.setState({ sound: false }));
    await settle();
    expect(audio.contexts).toHaveLength(0);
    view.unmount();
  });

  test("plays nothing, even with sound on, and a window opening by itself makes no context", async () => {
    const { settings, sound, Gesture } = await fresh();
    settings.useSettings.setState({ sound: true });
    render(<Gesture />);
    for (const cue of CUE_NAMES) sound.playCue(cue);
    await settle();
    expect(audio.contexts).toHaveLength(0);
    expect(audio.played).toHaveLength(0);
  });
});

describe("with sound off", () => {
  test("nothing is made and nothing plays, whatever is asked", async () => {
    const { settings, sound, Gesture } = await fresh();
    settings.useSettings.setState({ sound: false });
    render(<Gesture />);
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse" }));
    for (const cue of CUE_NAMES) sound.playCue(cue);
    await settle();
    expect(audio.contexts).toHaveLength(0);
    expect(audio.played).toHaveLength(0);
  });
});

describe("with sound saved off, though on by default", () => {
  test("the page's first commit fetches no sound chunk: the settings are read before the sound hook looks at them", async () => {
    const chunk = await countChunkFetches();
    const settings = await import("../../core/settings");
    const sound = await import("./sound");
    localStorage.setItem(settings.SETTINGS_KEY, JSON.stringify({ state: { sound: false }, version: 2 }));
    // The root's order: the settings read, then the sound hook.
    function Root() {
      settings.useSettingsSync();
      sound.useSoundGesture();
      return null;
    }
    render(<Root />);
    await settle();
    expect(settings.useSettings.getState().sound).toBe(false);
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse" }));
    await settle();
    chunk.done();
    expect(chunk.fetched()).toBe(0);
    expect(audio.contexts).toHaveLength(0);
    localStorage.clear();
  });

  // The test above holds only while the root reads the settings before the sound hook runs its effect: the order is checked in the
  // source, as settings.test.ts checks the root's <html>.
  test("the root calls useSettingsSync before useSoundGesture", () => {
    const root = readFileSync("app/root.tsx", "utf8");
    expect(root.indexOf("useSettingsSync();")).toBeGreaterThan(-1);
    expect(root.indexOf("useSettingsSync();")).toBeLessThan(root.indexOf("useSoundGesture();"));
  });
});

describe("with sound saved on", () => {
  test("the first click makes the one context, ambient, and runs it; the next clicks and keys make no other", async () => {
    const { settings, Gesture } = await fresh();
    settings.useSettings.setState({ sound: true });
    render(<Gesture />);
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse" }));
    expect(audio.contexts[0]!.state).toBe("suspended");
    await running();
    expect(audio.contexts).toHaveLength(1);
    expect(audio.session.type).toBe("ambient");
    document.body.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    document.body.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "a" }));
    expect(audio.contexts).toHaveLength(1);
  });

  test("a finger going down, which may be a scroll, and Escape are no gesture: the context waits for a real one", async () => {
    const { settings, Gesture } = await fresh();
    settings.useSettings.setState({ sound: true });
    render(<Gesture />);
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch" }));
    document.body.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, pointerType: "touch" }));
    document.body.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "Escape" }));
    expect(audio.contexts).toHaveLength(0);
    document.body.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerType: "touch" }));
    expect(audio.contexts).toHaveLength(1);
  });

  test("a key is a gesture too", async () => {
    const { settings, Gesture } = await fresh();
    settings.useSettings.setState({ sound: true });
    render(<Gesture />);
    document.body.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "Tab" }));
    expect(audio.contexts).toHaveLength(1);
  });

  test("each cue schedules its notes once the context runs", async () => {
    const { settings, sound, Gesture } = await fresh();
    settings.useSettings.setState({ sound: true });
    render(<Gesture />);
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse" }));
    await running();
    for (const cue of CUE_NAMES) {
      audio.played.length = 0;
      sound.playCue(cue);
      await vi.waitFor(() => expect(played()).toEqual(notes(cue)), WAIT);
    }
    expect(audio.contexts).toHaveLength(1);
  });

  test("a cue asked for in the click that wakes the context waits for it to run, then plays once", async () => {
    const { settings, sound, Gesture } = await fresh();
    settings.useSettings.setState({ sound: true });
    render(<Gesture />);
    // The chunk is in before the click, so the cue takes the path that holds it for the resume (not the one that waits for the chunk).
    await import("./synth");
    await settle();
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse" }));
    // The context is made and resuming, not yet running: the cue is held until the resume settles.
    sound.playCue("open");
    expect(audio.contexts[0]!.state).toBe("suspended");
    expect(audio.played).toHaveLength(0);
    await vi.waitFor(() => expect(played()).toEqual(notes("open")), WAIT);
  });

  test("turning it off while the first resume is still settling still ends suspended", async () => {
    const { settings, sound, Gesture } = await fresh();
    settings.useSettings.setState({ sound: true });
    render(<Gesture />);
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse" }));
    act(() => sound.setSound(false));
    await settle();
    expect(audio.contexts[0]!.state).toBe("suspended");
  });

  test("turning it off suspends the context and silences the cues", async () => {
    const { settings, sound, Gesture } = await fresh();
    settings.useSettings.setState({ sound: true });
    render(<Gesture />);
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse" }));
    await running();
    act(() => sound.setSound(false));
    await settle();
    expect(audio.contexts[0]!.state).toBe("suspended");
    audio.played.length = 0;
    sound.playCue("alert");
    await settle();
    expect(audio.played).toHaveLength(0);
    // And a click while it is off wakes nothing.
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse" }));
    await settle();
    expect(audio.contexts[0]!.state).toBe("suspended");
  });
});

describe("a click or a key a moment ago", () => {
  test("is told while sound is on, for half a second", async () => {
    const { settings, sound, Gesture } = await fresh();
    settings.useSettings.setState({ sound: true });
    render(<Gesture />);
    expect(sound.recentGesture()).toBe(false);
    const now = vi.spyOn(performance, "now");
    now.mockReturnValue(10_000);
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse" }));
    now.mockReturnValue(10_400);
    expect(sound.recentGesture()).toBe(true);
    now.mockReturnValue(10_600);
    expect(sound.recentGesture()).toBe(false);
    now.mockRestore();
  });
});

describe("the switch", () => {
  test("turning it on makes the context and plays a click, and it is saved", async () => {
    const { settings, sound, Gesture } = await fresh();
    render(<Gesture />);
    act(() => sound.setSound(true));
    await running();
    expect(settings.useSettings.getState().sound).toBe(true);
    expect(audio.contexts).toHaveLength(1);
    await vi.waitFor(() => expect(played()).toEqual(notes("open")), WAIT);
    expect(JSON.parse(localStorage.getItem(settings.SETTINGS_KEY)!).state.sound).toBe(true);
  });

  test("turning it on, off and on again keeps one context", async () => {
    const { sound, Gesture } = await fresh();
    render(<Gesture />);
    act(() => sound.setSound(true));
    await running();
    act(() => sound.setSound(false));
    act(() => sound.setSound(true));
    await settle();
    expect(audio.contexts).toHaveLength(1);
    expect(audio.contexts[0]!.state).toBe("running");
  });
});

test("the cues are named, each with notes of the two waves that are allowed", () => {
  expect(Object.keys(CUES).sort()).toEqual([...CUE_NAMES].sort());
  for (const notes of Object.values(CUES)) {
    expect(notes.length).toBeGreaterThan(0);
    for (const note of notes) {
      expect(["square", "triangle"]).toContain(note.wave);
      expect(note.duration).toBeGreaterThan(0);
      expect(note.duration).toBeLessThan(1);
      expect(note.gain).toBeGreaterThan(0);
      expect(note.gain).toBeLessThanOrEqual(1);
    }
  }
});
