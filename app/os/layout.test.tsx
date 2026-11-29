import type { ReactNode } from "react";

// The layout's boot state machine (app/os/layout.tsx): which of the boot screen, the boot animation, the desktop and the shut-down
// screen shows, through a first load, a later one, Restart, a skip, the window crossing the breakpoint, a slow or failed boot chunk.
// The layout keeps state at module level (the media snapshot, the chunks, the load's one decision), so each test loads a fresh copy
// of it (`vi.resetModules()`, then the imports). The desktop, the phone's page and the router are stubs; the boot animation, the tube
// and the boot screen are the real ones.

const control = vi.hoisted(() => ({
  wide: true,
  reduced: false,
  listeners: new Set<() => void>(),
  desktopMounts: 0,
  /** What the boot's chunk waits for, and whether it fails; and what the desktop's waits for. */
  chunk: { gate: null as Promise<void> | null, fail: false, desktopGate: null as Promise<void> | null },
}));

vi.mock("./sound/sound", () => ({ playCue: vi.fn() }));
vi.mock("react-router", () => ({ useLocation: () => ({ pathname: "/" }), useMatches: () => [], useNavigate: () => vi.fn() }));
vi.mock("./phone/phone-layout", () => ({ PhoneLayout: () => <p>the phone's page</p> }));
// Each test imports a fresh copy of the layout and the boot's chunk: the first transform of them can be slow when the whole suite runs
// at once, so warm them up (Vite keeps the transform) and give a test room.
vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 });
beforeAll(async () => {
  await import("./layout");
  await import("./boot/boot-sequence");
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame", "performance"] });
  Object.assign(control, { wide: true, reduced: false, desktopMounts: 0 });
  control.listeners.clear();
  control.chunk.gate = null;
  control.chunk.fail = false;
  control.chunk.desktopGate = null;
  sessionStorage.clear();
  localStorage.clear();
  window.matchMedia = ((query: string) => ({
    matches: query.includes("prefers-reduced-motion") ? control.reduced : control.wide,
    media: query,
    addEventListener: (_: string, listener: () => void) => control.listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => control.listeners.delete(listener),
  })) as unknown as typeof window.matchMedia;
});
let cleanup = () => {};
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/**
 * A page load: the first of a visit in its tab, or with `later` one after another page of the site in the same tab, as the Navigation
 * API tells them apart (app/os/boot/policy.ts; jsdom has no API of its own).
 */
async function open({ later = false }: { later?: boolean } = {}) {
  vi.resetModules();
  // Registered afresh each time, since each test wants a chunk slow, failing or quick on its own.
  vi.doMock("./desktop/desktop", async () => {
    const { useEffect } = await import("react");
    await control.chunk.desktopGate;
    return {
      Desktop: ({ onRestart, onShutDown }: { onRestart?: () => void; onShutDown?: () => void }): ReactNode => {
        useEffect(() => {
          control.desktopMounts++;
        }, []);
        return (
          <div data-testid="desktop">
            <button onClick={onRestart}>restart</button>
            <button onClick={onShutDown}>shut down</button>
          </div>
        );
      },
    };
  });
  vi.doMock("./boot/boot-sequence", async (importOriginal) => {
    if (control.chunk.fail) throw new Error("the boot's chunk could not be fetched");
    await control.chunk.gate;
    return importOriginal();
  });
  vi.stubGlobal("navigation", { currentEntry: { index: later ? 1 : 0 } });
  // A prerendered page has its `[data-layout]` when the module is evaluated: that is what starts the chunks on a wide screen.
  document.body.insertAdjacentHTML("afterbegin", '<i id="prerendered" data-layout="unknown"></i>');
  const testing = await import("@testing-library/react");
  const { createElement } = await import("react");
  const { OsLayout } = await import("./layout");
  document.getElementById("prerendered")?.remove();
  const view = testing.render(createElement(OsLayout));
  const act = testing.act;
  cleanup = testing.cleanup;
  // The chunks are dynamic imports, which no fake timer drives: wait for them to settle as well.
  const run = (ms: number) =>
    act(async () => {
      await vi.advanceTimersByTimeAsync(ms);
      await vi.dynamicImportSettled();
      await vi.advanceTimersByTimeAsync(0);
    });
  await run(0);
  return {
    run,
    act,
    unmount: view.unmount,
    held: () => view.container.querySelector(".boot-cover") !== null,
    fireEvent: testing.fireEvent,
    layout: () => view.container.querySelector("[data-layout]")!.getAttribute("data-layout"),
    fx: () => view.container.querySelector(".boot-fx")?.getAttribute("data-boot") ?? null,
    desktop: () => view.container.querySelector('[data-testid="desktop"]'),
    click: (name: string) =>
      act(async () => {
        const button = [...view.container.querySelectorAll("button")].find((b) => b.textContent?.includes(name));
        testing.fireEvent.click(button!);
      }),
    /** The window crossing the breakpoint. */
    resize: (wide: boolean) =>
      act(async () => {
        control.wide = wide;
        for (const listener of [...control.listeners]) listener();
      }),
    key: (key: string) => act(async () => void testing.fireEvent.keyDown(document, { key })),
  };
}

/** A page at its desktop: a load that played out (the boot is 3118 ms). */
async function desktop(page: Awaited<ReturnType<typeof open>>) {
  await page.run(4000);
  expect(page.layout()).toBe("desktop");
}

describe("a first load in a tab", () => {
  test("plays the boot over the boot screen, then shows the desktop", async () => {
    const page = await open();
    expect(page.layout()).toBe("boot");
    expect(page.fx()).toBe("dark");
    await page.run(500);
    expect(page.fx()).toBe("on");
    await page.run(2500);
    expect(page.fx()).toBe("log");
    await page.run(300);
    expect(page.layout()).toBe("desktop");
    expect(page.fx()).toBeNull();
  });

  test("goes from the log straight to the desktop: the boot screen never shows after it", async () => {
    let release = () => {};
    control.chunk.desktopGate = new Promise<void>((resolve) => (release = resolve));
    const page = await open();
    await page.run(3500);
    // The log is over and the desktop's code isn't here: the log holds, under its cover, and the layout is still the boot's.
    expect(page.layout()).toBe("boot");
    expect(page.fx()).toBe("log");
    expect(page.held()).toBe(true);
    release();
    await page.run(100);
    expect(page.layout()).toBe("desktop");
    expect(page.fx()).toBeNull();
  });

  test("a skip while the desktop's code is slow holds the dark tube, not the boot screen", async () => {
    let release = () => {};
    control.chunk.desktopGate = new Promise<void>((resolve) => (release = resolve));
    const page = await open();
    await page.run(500);
    await page.key("a");
    expect(page.held()).toBe(true);
    release();
    await page.run(100);
    expect(page.layout()).toBe("desktop");
    expect(page.fx()).toBeNull();
  });

  test("stores nothing, and a later load in the tab plays no boot and shows the desktop as soon as it is there", async () => {
    const first = await open();
    expect(first.fx()).toBe("dark");
    expect([sessionStorage.length, localStorage.length, document.cookie]).toEqual([0, 0, ""]);
    first.unmount();
    const later = await open({ later: true });
    expect(later.fx()).toBeNull();
    await later.run(10);
    expect(later.layout()).toBe("desktop");
  });

  test("with no boot, the tube waits dark for a slow desktop and wants no time of its own", async () => {
    let release = () => {};
    control.chunk.desktopGate = new Promise<void>((resolve) => (release = resolve));
    const page = await open({ later: true });
    await page.run(3000);
    expect(page.layout()).toBe("boot");
    expect(page.fx()).toBeNull();
    release();
    await page.run(10);
    expect(page.layout()).toBe("desktop");
  });

  describe("a prerendered page", () => {
    // Shown: the tab's history becomes the page's (its index among the site's run of entries), then the event.
    const shown = (index: number) => {
      (window as unknown as { navigation: { currentEntry: { index: number } } }).navigation.currentEntry.index = index;
      Object.defineProperty(document, "prerendering", { configurable: true, value: false });
      document.dispatchEvent(new Event("prerenderingchange"));
    };
    beforeEach(() => Object.defineProperty(document, "prerendering", { configurable: true, value: true }));
    afterEach(() => void delete (document as { prerendering?: boolean }).prerendering);

    test("plays nothing unseen, and plays the boot once shown as a first visit", async () => {
      const page = await open();
      await page.run(4000);
      expect(page.fx()).toBeNull();
      expect(page.layout()).toBe("boot");
      await page.act(async () => shown(0));
      await page.run(10);
      expect(page.fx()).toBe("dark");
    });

    // While prerendering its history is its own (index 0); shown in a tab where the site came first, it reads 1, and that decides.
    test("shown as a later load in the tab, shows the desktop with no boot", async () => {
      const page = await open();
      await page.run(500);
      expect(page.layout()).toBe("boot");
      await page.act(async () => shown(1));
      await page.run(10);
      expect(page.fx()).toBeNull();
      expect(page.layout()).toBe("desktop");
    });
  });

  test("plays none of it under reduced motion", async () => {
    control.reduced = true;
    const page = await open();
    expect(page.fx()).toBeNull();
    await page.run(10);
    expect(page.layout()).toBe("desktop");
    expect(sessionStorage.length).toBe(0);
  });

  test("a key skips it, to the desktop", async () => {
    const page = await open();
    await page.run(500);
    await page.key("a");
    expect(page.layout()).toBe("desktop");
    expect(page.fx()).toBeNull();
  });

  test("falls back to the desktop when the boot's code can't be fetched", async () => {
    control.chunk.fail = true;
    const page = await open();
    await page.run(10);
    expect(page.fx()).toBeNull();
    expect(page.layout()).toBe("desktop");
  });

  test("holds the boot screen while the boot's code is slow, then plays", async () => {
    let release = () => {};
    control.chunk.gate = new Promise<void>((resolve) => (release = resolve));
    const page = await open();
    await page.run(2000);
    expect(page.layout()).toBe("boot");
    expect(page.fx()).toBeNull();
    release();
    await page.run(100);
    expect(page.fx()).toBe("dark");
  });

  test("a window narrowed during it shows the phone's page, and widened again plays no boot", async () => {
    const page = await open();
    await page.run(500);
    await page.resize(false);
    expect(page.layout()).toBe("phone");
    expect(page.fx()).toBeNull();
    await page.resize(true);
    expect(page.layout()).toBe("boot");
    expect(page.fx()).toBeNull();
    await page.run(1400);
    expect(page.layout()).toBe("desktop");
  });

  // Pinned: before the guard, a boot chunk that arrived after the window had crossed the breakpoint mounted a load boot (with its
  // opaque cover) over the dark tube, against "a window widened past the breakpoint plays no boot".
  test("a slow boot chunk that arrives after the window crossed the breakpoint plays nothing", async () => {
    let release = () => {};
    control.chunk.gate = new Promise<void>((resolve) => (release = resolve));
    const page = await open();
    await page.resize(false);
    await page.resize(true);
    release();
    await page.run(100);
    expect(page.fx()).toBeNull();
    await page.run(1400);
    expect(page.layout()).toBe("desktop");
    expect(page.fx()).toBeNull();
  });
});

// Pinned: the held sequence is cleared for good once the desktop is up. Without that, a Shut Down after a played load brought the whole
// boot back over the shut-down screen, and its cover stayed.
describe("after a boot that played", () => {
  test("a Shut Down doesn't bring the boot back, and a Restart from there plays it once", async () => {
    const page = await open();
    await desktop(page);
    await page.click("shut down");
    expect(page.layout()).toBe("off");
    expect(page.fx()).toBeNull();
    await page.run(500);
    expect(page.fx()).toBeNull();
    await page.click("Click to restart.");
    expect(page.fx()).toBe("off");
    await page.run(4000);
    expect(page.layout()).toBe("desktop");
    expect(page.fx()).toBeNull();
  });
});

describe("Restart", () => {
  test("closes the picture over the desktop, boots under the dark, and starts the desktop afresh", async () => {
    const page = await open({ later: true });
    await desktop(page);
    expect(control.desktopMounts).toBe(1);
    await page.click("restart");
    expect(page.fx()).toBe("off");
    expect(page.layout()).toBe("desktop");
    expect(page.desktop()).not.toBeNull();
    await page.run(600);
    expect(page.layout()).toBe("boot");
    expect(page.desktop()).toBeNull();
    await page.run(3100);
    expect(page.layout()).toBe("desktop");
    expect(page.fx()).toBeNull();
    expect(control.desktopMounts).toBe(2);
  });

  // Pinned: before the fix, `covered` and `played` ran in one batch and cancelled out, so the desktop was never remounted and its
  // Projects window (opened on mount, after `closeAllWindows()`) stayed shut.
  test("skipped while the picture is still closing still starts the desktop afresh", async () => {
    const page = await open({ later: true });
    await desktop(page);
    await page.click("restart");
    await page.run(200);
    expect(page.fx()).toBe("off");
    await page.key("a");
    expect(page.layout()).toBe("desktop");
    expect(page.fx()).toBeNull();
    expect(control.desktopMounts).toBe(2);
  });

  // Pinned: before the fix the boot's code was only fetched when the page loaded wide with motion allowed, so a page that loaded
  // narrow and was widened (or loaded with motion reduced and was changed) restarted into no boot at all.
  test("plays the boot on a page that loaded narrow and was widened", async () => {
    control.wide = false;
    const page = await open();
    expect(page.layout()).toBe("phone");
    await page.resize(true);
    await page.run(1400);
    expect(page.layout()).toBe("desktop");
    await page.click("restart");
    await page.run(100);
    expect(page.fx()).toBe("off");
  });

  test("a second Restart while one plays is ignored", async () => {
    const page = await open({ later: true });
    await desktop(page);
    await page.click("restart");
    await page.run(100);
    await page.click("restart");
    // The second click restarted nothing: the picture is dark 520 ms after the first (a restarted sequence would be 450 ms in).
    await page.run(450);
    expect(page.layout()).toBe("boot");
    await page.run(5000);
    expect(page.layout()).toBe("desktop");
    expect(control.desktopMounts).toBe(2);
  });

  test("from the shut-down screen closes the picture over it, then boots", async () => {
    const page = await open({ later: true });
    await desktop(page);
    await page.click("shut down");
    expect(page.layout()).toBe("off");
    await page.click("Click to restart.");
    expect(page.fx()).toBe("off");
    expect(page.layout()).toBe("off");
    await page.run(600);
    expect(page.layout()).toBe("boot");
    await page.run(3100);
    expect(page.layout()).toBe("desktop");
  });

  test("under reduced motion plays no boot, as it did", async () => {
    control.reduced = true;
    const page = await open();
    await page.run(10);
    await page.click("restart");
    expect(page.fx()).toBeNull();
    expect(page.layout()).toBe("boot");
    await page.run(10);
    expect(page.layout()).toBe("desktop");
  });

  test("on a page that loaded with motion allowed and has since turned reduced motion on plays no boot too", async () => {
    const page = await open({ later: true });
    await desktop(page);
    control.reduced = true;
    await page.click("restart");
    expect(page.fx()).toBeNull();
    expect(page.layout()).toBe("boot");
    await page.run(10);
    expect(page.layout()).toBe("desktop");
  });
});
