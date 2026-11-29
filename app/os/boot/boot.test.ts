import { HOME, type FsNode } from "../../core/fs";
import { FOLDERS, PROJECTS } from "../../core/projects";
import { banner } from "../../core/shell";
import { GERO_VERSION } from "../../lab/gero";
import { BANNER, bootFacts, fsWalk, walkText, type Machine } from "./facts";
import { bootFrame } from "./frame";
import { BOOTED_KEY, claimLoadBoot } from "./policy";
import { logScript, logSpans } from "./script";
import { buildTimeline, PHASE_MS } from "./timeline";

const NOW = new Date("2026-11-26T23:55:22");
const machine: Machine = { memory: 8, processors: 10, width: 1512, height: 982, now: NOW };

const nodes = (node: FsNode): FsNode[] => [node, ...(node.kind === "dir" ? node.children.flatMap(nodes) : [])];

describe("the log's words", () => {
  test("the banner is the shell's own", () => {
    expect(BANNER).toBe(banner());
  });

  test("a machine's values are floors, and a value it doesn't give is -", () => {
    const facts = Object.fromEntries(bootFacts(machine).map((fact) => [fact.label, fact.value]));
    expect(facts).toMatchObject({ Memory: "at least 8 GB", Processors: "at least 10", Screen: "1512 x 982", Clock: "Thu Nov 26 2026 23:55:22" });
    const nothing = Object.fromEntries(bootFacts({ now: NOW }).map((fact) => [fact.label, fact.value]));
    expect(nothing).toMatchObject({ Memory: "-", Processors: "-", Screen: "-" });
  });

  test("a memory under a gigabyte is in megabytes", () => {
    expect(bootFacts({ ...machine, memory: 0.5 })[0]!.value).toBe("at least 512 MB");
    expect(bootFacts({ ...machine, memory: 0.25 })[0]!.value).toBe("at least 256 MB");
  });

  test("the clock is the shell's date", () => {
    expect(bootFacts(machine)[3]!.value).toBe(NOW.toString().slice(0, 24));
  });

  test("the OS's lines come from the data", () => {
    const facts = Object.fromEntries(bootFacts(machine).map((fact) => [fact.label, fact.value]));
    expect(facts.Projects).toBe(`${PROJECTS.length}: ${FOLDERS.map((f) => `${f} ${PROJECTS.filter((p) => p.folder === f).length}`).join(", ")}`);
    expect(facts.Lab).toBe(`gero ${GERO_VERSION}`);
    expect(facts["Jelly HD"]).toBeNull();
  });

  test("the file system's count is the tree's, node by node", () => {
    const all = nodes(HOME);
    const walk = fsWalk();
    expect(walk).toHaveLength(all.length);
    expect(walk[0]).toEqual([0, 1]);
    expect(walkText(walk.at(-1)!)).toBe(`files ${all.filter((n) => n.kind !== "dir").length}, directories ${all.filter((n) => n.kind === "dir").length}`);
    // Never going down.
    for (const [i, [files, dirs]] of walk.entries()) if (i) expect(files >= walk[i - 1]![0] && dirs >= walk[i - 1]![1]).toBe(true);
  });

  test("no line claims a result: nothing is tested", () => {
    const script = logScript(bootFacts(machine), fsWalk());
    const text = logSpans(script, script.duration).map((span) => span.text).join("");
    expect(text).not.toMatch(/\b(ok|pass(ed)?|done|fail(ed)?)\b/i);
    expect(text.split("\n").at(-1)).toBe("Starting up");
  });
});

describe("the log's script", () => {
  const script = logScript(bootFacts(machine), fsWalk());

  test("it types the banner a character at a time, so the first text painted is one character", () => {
    expect(logSpans(script, 0).map((span) => span.text).join("")).toBe("J");
    expect(logSpans(script, 16 * 5).map((span) => span.text).join("")).toBe("Jelly-");
  });

  test("it ends on the last line, with the labels and that line dim", () => {
    const spans = logSpans(script, script.duration);
    expect(spans.filter((span) => span.dim).map((span) => span.text.trim())).toEqual(
      expect.arrayContaining(["Memory", "Processors", "Screen", "Clock", "Jelly HD", "Projects", "Lab", "Starting up"]),
    );
    expect(spans.at(-1)).toEqual({ text: "Starting up", dim: true });
  });

  test("the count is rewritten in place while the file system is walked", () => {
    const during = script.events.find((event) => "walk" in event && event.walk.startsWith("files 5,"))!;
    const text = logSpans(script, during.at).map((span) => span.text).join("");
    expect(text).toMatch(/Jelly HD {4}files 5, directories \d+$/);
    expect(text.match(/files/g)).toHaveLength(1);
  });

  test("the mockup's length", () => {
    expect(script.duration).toBe(2158);
    expect(script.beep).toBeLessThan(script.duration);
  });
});

describe("the timeline", () => {
  const log = logScript(bootFacts(machine), fsWalk());

  test("a load goes dark, warms up and logs, and ends on the log: 3118 ms, no boot screen after it", () => {
    const load = buildTimeline("load", log);
    expect(load.segments.map((s) => s.phase)).toEqual(["dark", "on", "log"]);
    expect(load.total).toBe(PHASE_MS.dark + PHASE_MS.on + log.duration);
    expect(load.total).toBe(3118);
    expect(load.covered).toBe(0);
  });

  test("a restart closes the picture first: 3638 ms, covered once it is dark", () => {
    const restart = buildTimeline("restart", log);
    expect(restart.segments.map((s) => s.phase)).toEqual(["off", "dark", "on", "log"]);
    expect(restart.total).toBe(3638);
    expect(restart.covered).toBe(PHASE_MS.off);
  });
});

describe("a frame", () => {
  const log = logScript(bootFacts(machine), fsWalk());
  const load = buildTimeline("load", log);
  const restart = buildTimeline("restart", log);
  const at = (timeline: typeof load, phase: string, share: number) => {
    const segment = timeline.segments.find((s) => s.phase === phase)!;
    return bootFrame(timeline, segment.start + share * segment.duration);
  };

  test("is the same however it was reached", () => {
    expect(bootFrame(load, 1234)).toEqual(bootFrame(load, 1234));
  });

  test("the tube is dark first, then a dot, a line, and the raster opens", () => {
    expect(at(load, "dark", 0.5)).toMatchObject({ phase: "dark", cover: true, beam: null, log: null });
    const dot = at(load, "on", 0.1);
    expect(dot.beam!.width).toBeLessThan(0.02);
    const line = at(load, "on", 0.35);
    expect(line.beam!.width).toBeGreaterThan(0.3);
    expect(line.band).toBe(50);
    expect(at(load, "on", 0.95).band).toBeLessThan(2);
  });

  test("the log shows its text, over the cover", () => {
    const logging = at(load, "log", 0.5);
    expect(logging).toMatchObject({ phase: "log", cover: true });
    expect(logging.log!.length).toBeGreaterThan(1);
  });

  test("past the end the last frame is held: the log complete under its cover, never the boot screen", () => {
    const held = bootFrame(load, load.total + 5000);
    expect(held).toMatchObject({ phase: "log", cover: true, tint: 0, bloom: 0, beam: null });
    expect(held.log!.at(-1)).toEqual({ text: "Starting up", dim: true });
    expect(held.cursor).toBe(true);
  });

  test("a restart closes the picture to a line and a dot", () => {
    const closing = at(restart, "off", 0.2);
    expect(closing.bars).toBeGreaterThan(0);
    expect(closing.cover).toBe(false);
    expect(at(restart, "off", 0.41).bars).toBeCloseTo(50, 0);
    const dot = at(restart, "off", 0.9);
    expect(dot).toMatchObject({ cover: true, bars: 0 });
    expect(dot.beam!.width).toBeLessThan(0.02);
  });

  test("the brightness and the glow settle after the raster opens, then are gone", () => {
    const on = load.segments.find((s) => s.phase === "on")!;
    const early = bootFrame(load, on.start + 0.4 * on.duration + 10);
    const late = bootFrame(load, on.start + 0.4 * on.duration + 650);
    expect(early.tint).toBeGreaterThan(late.tint);
    expect(early.bloom).toBeGreaterThan(0.9);
    expect(at(load, "log", 0.9)).toMatchObject({ tint: 0, bloom: 0 });
  });

  test("the cursor blinks once the log has ended", () => {
    const segment = load.segments.find((s) => s.phase === "log")!;
    const first = bootFrame(load, segment.start + log.last + 10).cursor;
    const next = bootFrame(load, segment.start + log.last + 275).cursor;
    expect(first).not.toBe(next);
  });
});

describe("when it plays", () => {
  const storage = (initial: Record<string, string> = {}, throws = false) => {
    const data = { ...initial };
    return {
      getItem: (key: string) => {
        if (throws) throw new Error("blocked");
        return data[key] ?? null;
      },
      setItem: (key: string, value: string) => {
        if (throws) throw new Error("blocked");
        data[key] = value;
      },
    };
  };

  test("the first load in a tab does, and claims the tab", () => {
    const tab = storage();
    expect(claimLoadBoot(tab)).toBe(true);
    expect(tab.getItem(BOOTED_KEY)).toBe("1");
    expect(claimLoadBoot(tab)).toBe(false);
  });

  test("a tab already claimed doesn't", () => {
    expect(claimLoadBoot(storage({ [BOOTED_KEY]: "1" }))).toBe(false);
  });

  test("storage that throws plays it, as a first visit", () => {
    expect(claimLoadBoot(storage({}, true))).toBe(true);
    expect(claimLoadBoot(null)).toBe(true);
  });
});
