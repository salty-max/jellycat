import { HOME, type FsNode } from "../../core/fs";
import { FOLDERS, PROJECTS } from "../../core/projects";
import { banner } from "../../core/shell";
import { GERO_VERSION } from "../../lab/gero";
import { BANNER, bootFacts, fsWalk, walkText, type Machine } from "./facts";
import { bootFrame } from "./frame";
import { bootsOnLoad, readLoadSignals, type LoadSignals } from "./policy";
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
    const facts = Object.fromEntries(bootFacts(machine, "en").map((fact) => [fact.label, fact.value]));
    expect(facts).toMatchObject({ Memory: "at least 8 GB", Processors: "at least 10", Screen: "1512 x 982", Clock: "Thu Nov 26 2026 23:55:22" });
    const nothing = Object.fromEntries(bootFacts({ now: NOW }, "en").map((fact) => [fact.label, fact.value]));
    expect(nothing).toMatchObject({ Memory: "-", Processors: "-", Screen: "-" });
  });

  test("a memory under a gigabyte is in megabytes", () => {
    expect(bootFacts({ ...machine, memory: 0.5 }, "en")[0]!.value).toBe("at least 512 MB");
    expect(bootFacts({ ...machine, memory: 0.25 }, "en")[0]!.value).toBe("at least 256 MB");
  });

  test("the clock is the shell's date", () => {
    expect(bootFacts(machine, "en")[3]!.value).toBe(NOW.toString().slice(0, 24));
  });

  test("the OS's lines come from the data", () => {
    const facts = Object.fromEntries(bootFacts(machine, "en").map((fact) => [fact.label, fact.value]));
    expect(facts.Projects).toBe(`${PROJECTS.length}: ${FOLDERS.map((f) => `${f} ${PROJECTS.filter((p) => p.folder === f).length}`).join(", ")}`);
    expect(facts.Lab).toBe(`gero ${GERO_VERSION}`);
    expect(facts["Jelly HD"]).toBeNull();
  });

  test("the file system's count is the tree's, node by node", () => {
    const all = nodes(HOME);
    const walk = fsWalk();
    expect(walk).toHaveLength(all.length);
    expect(walk[0]).toEqual([0, 1]);
    expect(walkText(walk.at(-1)!, "en")).toBe(`files ${all.filter((n) => n.kind !== "dir").length}, directories ${all.filter((n) => n.kind === "dir").length}`);
    // Never going down.
    for (const [i, [files, dirs]] of walk.entries()) if (i) expect(files >= walk[i - 1]![0] && dirs >= walk[i - 1]![1]).toBe(true);
  });

  test("no line claims a result: nothing is tested", () => {
    const script = logScript(bootFacts(machine, "en"), fsWalk(), "en");
    const text = logSpans(script, script.duration).map((span) => span.text).join("");
    expect(text).not.toMatch(/\b(ok|pass(ed)?|done|fail(ed)?)\b/i);
    expect(text.split("\n").at(-1)).toBe("Starting up");
  });
});

describe("the log's script", () => {
  const script = logScript(bootFacts(machine, "en"), fsWalk(), "en");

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
    expect(script.duration).toBe(2164);
    expect(script.beep).toBeLessThan(script.duration);
  });
});

describe("the timeline", () => {
  const log = logScript(bootFacts(machine, "en"), fsWalk(), "en");

  test("a load goes dark, warms up and logs, and ends on the log: 3124 ms, no boot screen after it", () => {
    const load = buildTimeline("load", log);
    expect(load.segments.map((s) => s.phase)).toEqual(["dark", "on", "log"]);
    expect(load.total).toBe(PHASE_MS.dark + PHASE_MS.on + log.duration);
    expect(load.total).toBe(3124);
    expect(load.covered).toBe(0);
  });

  test("a restart closes the picture first: 3644 ms, covered once it is dark", () => {
    const restart = buildTimeline("restart", log);
    expect(restart.segments.map((s) => s.phase)).toEqual(["off", "dark", "on", "log"]);
    expect(restart.total).toBe(3644);
    expect(restart.covered).toBe(PHASE_MS.off);
  });
});

describe("a frame", () => {
  const log = logScript(bootFacts(machine, "en"), fsWalk(), "en");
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
  const SITE = "https://jellycat.fr";
  // Each case as the system Chrome reported it on a two-origin probe (Navigation Timing's type, the Navigation API's index, the referrer).
  const load = (signals: Partial<LoadSignals>): LoadSignals => ({ referrer: "", origin: SITE, ...signals });

  test.each([
    ["a fresh tab (an address typed, a bookmark)", load({ type: "navigate", index: 0 }), true],
    ["a reload", load({ type: "reload", index: 0 }), false],
    ["a full load from a link on the site, in the same tab", load({ type: "navigate", index: 1, referrer: `${SITE}/` }), false],
    ["an address typed again in the same tab", load({ type: "navigate", index: 1 }), false],
    ["a new tab opened from a link on the site", load({ type: "navigate", index: 0, referrer: `${SITE}/` }), true],
    ["a link from another site, in a fresh tab", load({ type: "navigate", index: 0, referrer: "https://elsewhere.test/" }), true],
    ["Back from another site", load({ type: "back_forward", index: 1, referrer: `${SITE}/` }), false],
    // The trade-off the user accepted (docs/boot-plan.md, When it plays): the site's run starts again after another site's pages.
    ["a tab that left for another site and comes back by a link", load({ type: "navigate", index: 0, referrer: "https://elsewhere.test/" }), true],
  ])("%s: %s", (_case, signals, plays) => {
    expect(bootsOnLoad(signals)).toBe(plays);
  });

  test.each([
    ["a fresh tab", load({ type: "navigate" }), true],
    ["a reload", load({ type: "reload" }), false],
    ["Back", load({ type: "back_forward" }), false],
    ["a load from a link on the site", load({ type: "navigate", referrer: `${SITE}/projects/hundo` }), false],
    ["a link from another site", load({ type: "navigate", referrer: "https://elsewhere.test/" }), true],
    // Without the API a new tab from the site's own link looks like a later load: it plays no boot there.
    ["a new tab opened from a link on the site", load({ type: "navigate", referrer: `${SITE}/` }), false],
    ["a browser that gives nothing", load({}), true],
  ])("without the Navigation API, %s: %s", (_case, signals, plays) => {
    expect(bootsOnLoad(signals)).toBe(plays);
  });

  test("a referrer that isn't an address is no page of the site", () => {
    expect(bootsOnLoad(load({ referrer: "not a url" }))).toBe(true);
  });

  test("reads the browser's own signals and writes nothing", () => {
    const stored = [localStorage.length, sessionStorage.length, document.cookie];
    const signals = readLoadSignals();
    expect(signals.origin).toBe(location.origin);
    expect(signals.referrer).toBe(document.referrer);
    expect([localStorage.length, sessionStorage.length, document.cookie]).toEqual(stored);
  });
});

describe("the log in French", () => {
  const facts = bootFacts(machine, "fr");

  test("its labels fit the 12-character column, with a space after the longest", () => {
    expect(facts.map((fact) => fact.label)).toEqual(["Mémoire", "Processeurs", "Écran", "Horloge", "Jelly HD", "Projets", "Labo"]);
    for (const fact of facts) expect(fact.label.length).toBeLessThan(12);
  });

  test("its values: the floors in French units, the clock as date says it, the folders as the desktop names them", () => {
    const values = Object.fromEntries(facts.map((fact) => [fact.label, fact.value]));
    expect(values).toMatchObject({ Mémoire: "au moins 8 Go", Processeurs: "au moins 10", Écran: "1512 x 982", Horloge: "jeu. 26 nov. 2026 23:55:22", Labo: `gero ${GERO_VERSION}` });
    expect(values.Projets).toMatch(/^\d+\u00a0: web \d+, addons \d+, moteurs \d+, outils \d+$/);
    expect(bootFacts({ ...machine, memory: 0.5 }, "fr")[0]!.value).toBe("au moins 512 Mo");
    expect(walkText([21, 25], "fr")).toBe("fichiers 21, dossiers 25");
  });

  test("its last line is French too", () => {
    const script = logScript(facts, fsWalk(), "fr");
    const text = logSpans(script, script.duration).map((span) => span.text).join("");
    expect(text.split("\n").at(-1)).toBe("Démarrage");
    expect(text).toContain("fichiers ");
    expect(text).not.toMatch(/Memory|Processors|Starting up|files /);
  });
});
