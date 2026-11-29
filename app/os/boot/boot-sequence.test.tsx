import { act, render } from "@testing-library/react";
import { Crt } from "../crt";
import { playCue } from "../sound/sound";
import { BootSequence } from "./boot-sequence";

vi.mock("../sound/sound", () => ({ playCue: vi.fn() }));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance", "setTimeout", "clearTimeout"] });
});
afterEach(() => {
  vi.useRealTimers();
});

const play = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const setup = (mode: "load" | "restart" = "load") => {
  const onCovered = vi.fn();
  const onDone = vi.fn();
  const view = render(
    <Crt>
      <h1>Jelly-OS 1.0</h1>
      <BootSequence mode={mode} onCovered={onCovered} onDone={onDone} />
    </Crt>,
  );
  return { onCovered, onDone, ...view };
};
const layer = (container: HTMLElement) => container.querySelector<HTMLElement>(".boot-fx")!;
const key = (init: KeyboardEventInit) => act(() => void document.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, ...init })));

test("it is hidden from screen readers and takes no clicks, and the page's name stays", () => {
  const { container, getByRole } = setup();
  expect(layer(container)).toHaveAttribute("aria-hidden", "true");
  expect(layer(container).querySelector("[tabindex],button,a,input,[aria-live]")).toBeNull();
  expect(getByRole("heading", { name: "Jelly-OS 1.0" })).toBeInTheDocument();
});

test("a load goes through the dark, the warm-up and the log, then ends once at 3818 ms", () => {
  const { container, onDone, onCovered } = setup();
  play(100);
  expect(layer(container)).toHaveAttribute("data-boot", "dark");
  play(500);
  expect(layer(container)).toHaveAttribute("data-boot", "on");
  play(900);
  expect(layer(container)).toHaveAttribute("data-boot", "log");
  expect(container.querySelector(".boot-log")).toBeInTheDocument();
  play(2000);
  expect(layer(container)).toHaveAttribute("data-boot", "still");
  expect(onDone).not.toHaveBeenCalled();
  play(500);
  expect(onDone).toHaveBeenCalledOnce();
  // A load has no picture to close: it is covered from the start.
  expect(onCovered).not.toHaveBeenCalled();
});

test("the log is one block of inline text: no block per line", () => {
  const { container } = setup();
  play(1500);
  const log = container.querySelector(".boot-log")!;
  expect([...log.children].every((child) => child.tagName === "SPAN")).toBe(true);
  expect(log.querySelector("div,p,br")).toBeNull();
});

test("a restart is covered once the picture has closed, then ends at 4338 ms", () => {
  const { onCovered, onDone } = setup("restart");
  play(500);
  expect(onCovered).not.toHaveBeenCalled();
  play(100);
  expect(onCovered).toHaveBeenCalledOnce();
  play(3700);
  expect(onDone).not.toHaveBeenCalled();
  play(100);
  expect(onDone).toHaveBeenCalledOnce();
  expect(onCovered).toHaveBeenCalledOnce();
});

test("the beep goes when the log ends, once", () => {
  setup();
  play(1000);
  expect(playCue).not.toHaveBeenCalled();
  play(2200);
  expect(playCue).toHaveBeenCalledExactlyOnceWith("post");
});

test("a key skips it, and the callbacks are called once", () => {
  const { onDone } = setup();
  play(300);
  key({ key: "a" });
  key({ key: "b" });
  expect(onDone).toHaveBeenCalledOnce();
});

test("a click skips it", () => {
  const { onDone } = setup();
  play(300);
  act(() => void document.dispatchEvent(new Event("pointerdown", { bubbles: true })));
  expect(onDone).toHaveBeenCalledOnce();
});

test("a lone modifier, a browser shortcut and a held key don't skip it", () => {
  const { onDone } = setup();
  play(300);
  key({ key: "Shift" });
  key({ key: "r", metaKey: true });
  key({ key: "r", ctrlKey: true });
  key({ key: "a", repeat: true });
  expect(onDone).not.toHaveBeenCalled();
});

test("skipping a restart from the picture closing still covers it first", () => {
  const { onCovered, onDone } = setup("restart");
  play(200);
  key({ key: "Enter" });
  expect(onCovered).toHaveBeenCalledOnce();
  expect(onDone).toHaveBeenCalledOnce();
});

test("an event from before it mounted (the click or key that restarted) doesn't skip it", () => {
  const { onDone } = setup("restart");
  play(100);
  const old = new KeyboardEvent("keydown", { key: "Enter", bubbles: true });
  Object.defineProperty(old, "timeStamp", { value: -1 });
  act(() => void document.dispatchEvent(old));
  expect(onDone).not.toHaveBeenCalled();
});

test("it takes nothing with it: unmounted, it listens to nothing", () => {
  const { onDone, unmount } = setup();
  unmount();
  key({ key: "a" });
  play(5000);
  expect(onDone).not.toHaveBeenCalled();
});
