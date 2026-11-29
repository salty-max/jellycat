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

test("a load goes through the dark, the warm-up and the log, then ends once at 3124 ms, holding the log", () => {
  const { container, onDone, onCovered } = setup();
  play(100);
  expect(layer(container)).toHaveAttribute("data-boot", "dark");
  play(500);
  expect(layer(container)).toHaveAttribute("data-boot", "on");
  play(900);
  expect(layer(container)).toHaveAttribute("data-boot", "log");
  expect(container.querySelector(".boot-log")).toBeInTheDocument();
  play(1200);
  expect(onDone).not.toHaveBeenCalled();
  play(500);
  expect(onDone).toHaveBeenCalledOnce();
  // Over, it stays on its last frame (the log, complete, under the cover) until the layout takes it away.
  expect(container.querySelector(".boot-cover")).toBeInTheDocument();
  expect(container.querySelector(".boot-log")).toHaveTextContent("Starting up");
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

test("a restart is covered once the picture has closed, then ends at 3644 ms", () => {
  const { onCovered, onDone } = setup("restart");
  play(500);
  expect(onCovered).not.toHaveBeenCalled();
  play(100);
  expect(onCovered).toHaveBeenCalledOnce();
  play(3000);
  expect(onDone).not.toHaveBeenCalled();
  play(100);
  expect(onDone).toHaveBeenCalledOnce();
  expect(onCovered).toHaveBeenCalledOnce();
});

test("the beep goes when the log ends, once", () => {
  setup();
  play(1000);
  expect(playCue).not.toHaveBeenCalled();
  play(1800);
  expect(playCue).toHaveBeenCalledExactlyOnceWith("post");
});

test("a key skips it, and the callbacks are called once", () => {
  const { onDone } = setup();
  play(300);
  key({ key: "a" });
  key({ key: "b" });
  expect(onDone).toHaveBeenCalledOnce();
  // A skip shows the whole log, held.
  expect(document.querySelector(".boot-log")).toHaveTextContent("Starting up");
});

// Pinned: before, the skipping key or click also reached the desktop under the picture (an icon selected, a menu reopened).
test("the key or click that skips it doesn't also reach what is under it", () => {
  const { onDone } = setup();
  const under = document.createElement("button");
  document.body.append(under);
  const seen = vi.fn();
  document.body.addEventListener("keydown", seen);
  document.body.addEventListener("click", seen);
  document.body.addEventListener("pointerdown", seen);
  play(300);
  act(() => void under.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })));
  expect(onDone).toHaveBeenCalledOnce();
  expect(seen).not.toHaveBeenCalled();
  for (const type of ["keydown", "click", "pointerdown"]) document.body.removeEventListener(type, seen);
  under.remove();
});

test("the click that skips it doesn't reach what is under it, and the next one does", () => {
  const { onDone } = setup();
  const under = document.createElement("button");
  document.body.append(under);
  const seen = vi.fn();
  document.body.addEventListener("pointerdown", seen);
  document.body.addEventListener("click", seen);
  play(300);
  act(() => {
    under.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    under.dispatchEvent(new Event("pointerup", { bubbles: true }));
    under.dispatchEvent(new Event("click", { bubbles: true }));
  });
  play(10);
  expect(onDone).toHaveBeenCalledOnce();
  expect(seen).not.toHaveBeenCalled();
  play(400);
  act(() => void under.dispatchEvent(new Event("click", { bubbles: true })));
  expect(seen).toHaveBeenCalledOnce();
  for (const type of ["click", "pointerdown"]) document.body.removeEventListener(type, seen);
  under.remove();
});

// Pinned: before, a touch that turned into a scroll (a pointerdown, then a pointercancel, no click) left the swallower armed, and it
// ate the visitor's next real click.
test("a press that ends in no click doesn't eat the next click", () => {
  setup();
  const under = document.createElement("button");
  document.body.append(under);
  const seen = vi.fn();
  document.body.addEventListener("click", seen);
  play(300);
  act(() => {
    under.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    under.dispatchEvent(new Event("pointercancel", { bubbles: true }));
  });
  play(400);
  act(() => void under.dispatchEvent(new Event("click", { bubbles: true })));
  expect(seen).toHaveBeenCalledOnce();
  document.body.removeEventListener("click", seen);
  under.remove();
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
