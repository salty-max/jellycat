import { findTyped, RUN_MS, typedChar, typeKey, type Run } from "./typeahead";

const DESKTOP = ["Jelly HD", "Projects", "Readme", "Terminal", "Lab", "Contact", "Sectors", "Trash"];
const BUREAU = ["Jelly HD", "Projets", "Lisez-moi", "Terminal", "Labo", "Contact", "Secteurs", "Corbeille"];
const key = (value: string, extra: object = {}) => ({ key: value, ctrlKey: false, metaKey: false, altKey: false, ...extra });

test("a letter or a digit starts a run, any character goes on with it; a modifier or a named key is none", () => {
  expect(typedChar(key("t"), false)).toBe("t");
  expect(typedChar(key("T", { shiftKey: true }), false)).toBe("T");
  expect(typedChar(key("é"), false)).toBe("é");
  expect(typedChar(key("4"), false)).toBe("4");
  for (const modifier of ["ctrlKey", "metaKey", "altKey"]) expect(typedChar(key("a", { [modifier]: true }), false)).toBeNull();
  for (const named of ["ArrowDown", "Enter", "Home", "End", "Shift", "Tab", "Dead", "Process"]) expect(typedChar(key(named), false)).toBeNull();
  // A lone space or mark stays free; inside a run it counts (`Jelly HD`, `Lisez-moi`).
  for (const mark of [" ", "?", "/", "-", "'"]) {
    expect(typedChar(key(mark), false)).toBeNull();
    expect(typedChar(key(mark), true)).toBe(mark);
  }
});

test("a letter goes to the next name that starts with it, round to the start, case aside", () => {
  expect(findTyped(DESKTOP, 0, "t", "en")).toBe(3);
  expect(findTyped(DESKTOP, 3, "t", "en")).toBe(7);
  expect(findTyped(DESKTOP, 7, "t", "en")).toBe(3);
  expect(findTyped(DESKTOP, 0, "R", "en")).toBe(2);
  expect(findTyped(DESKTOP, 0, "x", "en")).toBe(-1);
  // The same letter again steps on, as one does.
  expect(findTyped(DESKTOP, 3, "tt", "en")).toBe(7);
});

test("several letters find the first name from the focused one on that starts with them", () => {
  expect(findTyped(DESKTOP, 3, "te", "en")).toBe(3);
  expect(findTyped(DESKTOP, 3, "tr", "en")).toBe(7);
  expect(findTyped(DESKTOP, 0, "jelly h", "en")).toBe(0);
  expect(findTyped(DESKTOP, 1, "pro", "en")).toBe(1);
});

test("in the page's language, accents aside", () => {
  expect(findTyped(BUREAU, 0, "l", "fr")).toBe(2);
  expect(findTyped(BUREAU, 2, "lab", "fr")).toBe(4);
  expect(findTyped(BUREAU, 0, "co", "fr")).toBe(5);
  expect(findTyped(["Écran", "Effets"], 1, "e", "fr")).toBe(0);
  expect(findTyped(["Écran", "Effets"], 1, "ec", "fr")).toBe(0);
});

test("a run ends after a second's pause", () => {
  const event = (value: string, timeStamp: number) => ({ ...key(value), timeStamp });
  let run: Run = { typed: "", at: 0 };
  let step = typeKey(run, event("t", 1000), DESKTOP, 0, "en");
  expect(step.found).toBe(3);
  run = step.run;
  step = typeKey(run, event("r", 1000 + RUN_MS - 1), DESKTOP, 3, "en");
  expect(step).toEqual({ run: { typed: "tr", at: 1000 + RUN_MS - 1 }, found: 7 });
  run = step.run;
  // After the pause `r` starts a new run: Readme, the next name with an R from Trash, round to the start.
  step = typeKey(run, event("r", 1000 + 3 * RUN_MS), DESKTOP, 7, "en");
  expect(step).toEqual({ run: { typed: "r", at: 1000 + 3 * RUN_MS }, found: 2 });
  // Shift, for a capital, leaves the run going; another key ends it, and says nothing.
  expect(typeKey(step.run, event("Shift", 1000 + 3 * RUN_MS + 10), DESKTOP, 2, "en")).toEqual({ run: step.run, found: null });
  expect(typeKey(step.run, event("ArrowDown", 1000 + 3 * RUN_MS + 10), DESKTOP, 2, "en")).toEqual({ run: { typed: "", at: 0 }, found: null });
});
