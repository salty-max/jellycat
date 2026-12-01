// @vitest-environment node
// Sectors played headless against the real module, the pinned release scripts/gero-assets.mjs fetched into .cache/gero (Vitest's
// globalSetup runs it): the program, its twelve disks, the moves, Undo, the pointer, the commands, the state and the screen.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { beforeAll, describe, expect, test } from "vitest";
import { GERO_ASSETS } from "../lab/gero";
import { GeroModule, ModuleLoadError, Status } from "../lab/module";
import { parseDiagnostics } from "../lab/run";
import { Player } from "./player";
import { ENTRY, Game, PROGRAM, TURN_CAP, type GameFault } from "./run";
import { SOLUTIONS } from "./solutions";

const CACHE = join(import.meta.dirname, "..", "..", ".cache", "gero");
let wasm: Uint8Array<ArrayBuffer>;

beforeAll(async () => {
  wasm = new Uint8Array(await readFile(join(CACHE, GERO_ASSETS.wasm.file)));
});

const load = () => GeroModule.instantiate(wasm);
const open = (game = new Game(load)) => Player.open(game);

describe("the program", () => {
  test("builds with no diagnostic", async () => {
    const module = await load();
    module.putFiles(PROGRAM);
    const checked = module.check(ENTRY, "gr");
    expect(checked.status).toBe(Status.ok);
    expect(parseDiagnostics(checked.diagnosticsJson)).toEqual([]);
    const built = module.build(ENTRY, "gr");
    expect(built.status).toBe(Status.ok);
    expect(parseDiagnostics(built.diagnosticsJson)).toEqual([]);
    expect(built.payload!.length).toBeGreaterThan(0);
  });

  test("opens on disk 1 of 12, its start written", async () => {
    const player = await open();
    expect(player.state).toEqual({
      disk: 0,
      disks: 12,
      written: 1,
      total: 19,
      done: false,
      row: 0,
      col: 0,
      free: ["down", "right"],
      width: 5,
      height: 4,
      left: 10,
      top: 3,
    });
    expect(player.cue).toBeNull();
  });
});

describe("the twelve disks", () => {
  test("grow from 5x4 to 9x6, each centred on the 40 by 14 screen", async () => {
    const player = await open();
    const sizes = SOLUTIONS.map((_, n) => {
      const { width, height, left, top } = player.load(n).state;
      expect(left).toBe(Math.floor((40 - (width * 4 - 1)) / 2));
      expect(top).toBe(Math.floor((14 - (height * 2 - 1)) / 2));
      return `${width}x${height}`;
    });
    expect(sizes).toEqual(["5x4", "5x4", "6x4", "6x5", "7x5", "7x5", "8x5", "8x5", "9x5", "8x6", "9x6", "9x6"]);
  });

  test("each stored solution writes every free sector in one stroke and sets done", async () => {
    const player = await open();
    for (const [n, moves] of SOLUTIONS.entries()) {
      const start = player.load(n).state;
      expect(start, `disk ${n + 1}`).toMatchObject({ disk: n, written: 1, total: moves.length + 1, done: false });
      const cues = player.play(moves);
      expect(cues.slice(0, -1).every((cue) => cue === "step"), `disk ${n + 1}`).toBe(true);
      expect(cues.at(-1), `disk ${n + 1}`).toBe("done");
      expect(player.state, `disk ${n + 1}`).toMatchObject({ written: start.total, done: true, free: [] });
    }
  });

  test("a turn stays well under the cap, the longest under 30,000 instructions", async () => {
    // Small slices, so a turn's count is what it took and not the slice it ended in.
    const player = await open(new Game(load, { sliceSteps: 64 }));
    let longest = player.lastSteps;
    for (const [n, moves] of SOLUTIONS.entries()) {
      player.load(n);
      longest = Math.max(longest, player.lastSteps);
      for (const letter of moves) {
        player.play(letter);
        longest = Math.max(longest, player.lastSteps);
      }
    }
    // A run across a whole row of the largest disk.
    player.load(10);
    player.pressSector(3, 0);
    longest = Math.max(longest, player.lastSteps);
    expect(longest).toBeLessThan(30_000);
    expect(longest * 8).toBeLessThan(TURN_CAP);
  });
});

describe("a move", () => {
  test("goes to a free neighbour, writes it and asks for step", async () => {
    const player = await open();
    player.press("right");
    expect(player.cue).toBe("step");
    expect(player.state).toMatchObject({ written: 2, row: 0, col: 1 });
  });

  test("into a bad sector, a written one or off the disk is refused, asks for bump and changes nothing", async () => {
    const player = await open();
    const before = player.screen();
    player.press("up");
    expect(player.cue).toBe("bump");
    player.press("left");
    expect(player.cue).toBe("bump");
    expect(player.screen()).toEqual(before);
    expect(player.state).toMatchObject({ written: 1, row: 0, col: 0 });

    player.press("right");
    player.press("left");
    expect(player.cue).toBe("bump");
    expect(player.state).toMatchObject({ written: 2, row: 0, col: 1 });

    // Disk 12's start has a bad sector on its right.
    player.load(11);
    expect(player.state).toMatchObject({ row: 3, col: 3, free: ["up", "down", "left"] });
    player.press("right");
    expect(player.cue).toBe("bump");
    expect(player.state).toMatchObject({ written: 1, row: 3, col: 3 });
  });

  test("of a done disk's last sector asks for done; a done disk refuses moves", async () => {
    const player = await open();
    player.play(SOLUTIONS[0]!);
    expect(player.cue).toBe("done");
    player.press("up");
    expect(player.cue).toBe("bump");
    expect(player.state.done).toBe(true);
  });

  test("of two keys in one turn takes them in order: up, down, left, right", async () => {
    const player = await open();
    // Above disk 1's bad sector: down is refused first, then right moves; the other way round both would move.
    player.play("RRRD");
    player.press("right", "down");
    expect(player.state).toMatchObject({ written: 6, row: 1, col: 4 });
  });
});

describe("Undo", () => {
  test("takes back the last move, one at a time, back to the start and no further", async () => {
    const player = await open();
    player.play("DDD");
    expect(player.state).toMatchObject({ written: 4, row: 3, col: 0 });
    for (const [written, row] of [[3, 2], [2, 1], [1, 0]]) {
      player.press("back");
      expect(player.cue).toBe("step");
      expect(player.state).toMatchObject({ written, row, col: 0 });
    }
    const start = player.screen();
    player.press("back");
    expect(player.cue).toBe("bump");
    expect(player.state).toMatchObject({ written: 1, row: 0, col: 0 });
    expect(player.screen()).toEqual(start);
  });

  test("frees the sector it takes back, and takes a done disk back to not done", async () => {
    const player = await open();
    player.play("D");
    player.press("back");
    player.play("D");
    expect(player.cue).toBe("step");
    expect(player.state).toMatchObject({ written: 2, row: 1, col: 0 });

    player.load(0);
    player.play(SOLUTIONS[0]!);
    player.press("back");
    expect(player.state).toMatchObject({ done: false, written: 18 });
  });
});

describe("a pointer press", () => {
  test("on a free sector in line with the head runs it there, a move a sector, which Undo takes back one at a time", async () => {
    const player = await open();
    player.pressSector(0, 4);
    expect(player.cue).toBe("step");
    expect(player.state).toMatchObject({ written: 5, row: 0, col: 4 });
    player.pressSector(3, 4, 0);
    expect(player.state).toMatchObject({ written: 8, row: 3, col: 4 });
    player.pressSector(3, 0, 2);
    expect(player.state).toMatchObject({ written: 12, row: 3, col: 0 });
    player.press("back");
    expect(player.state).toMatchObject({ written: 11, row: 3, col: 1 });
  });

  test("across a written sector to a free one is refused", async () => {
    const player = await open();
    // Around to row 2, column 1: the head's row has the written sector at column 2, then a free one at column 3.
    player.play("RDDLU");
    expect(player.state).toMatchObject({ written: 6, row: 1, col: 0 });
    const before = player.state;
    player.pressSector(1, 2);
    expect(player.cue).toBe("bump");
    expect(player.state).toEqual(before);
    player.pressSector(1, 4);
    expect(player.cue).toBe("bump");
    expect(player.state).toEqual(before);
  });

  test("that writes the last sector asks for done", async () => {
    const player = await open();
    const moves = SOLUTIONS[0]!;
    player.play(moves.slice(0, -1));
    const [down, right] = { U: [-1, 0], D: [1, 0], L: [0, -1], R: [0, 1] }[moves.at(-1) as "U" | "D" | "L" | "R"];
    player.pressSector(player.state.row + down!, player.state.col + right!);
    expect(player.cue).toBe("done");
    expect(player.state.done).toBe(true);
  });

  test("is refused, with bump and nothing written, across a bad or a written sector, off the line, on the head, a gap or off the disk", async () => {
    const player = await open();
    player.play("DD");
    const at = player.state;
    expect(at).toMatchObject({ written: 3, row: 2, col: 0 });
    const screen = player.screen();
    const refused = (what: string, press: () => void) => {
      press();
      expect(player.cue, what).toBe("bump");
      expect(player.state, what).toEqual(at);
      expect(player.screen(), what).toEqual(screen);
    };
    refused("across the bad sector at row 3, column 4", () => player.pressSector(2, 4));
    refused("onto the written start", () => player.pressSector(0, 0));
    refused("on a written sector beside the head", () => player.pressSector(1, 0));
    refused("off the head's row and column", () => player.pressSector(1, 1));
    refused("on the head", () => player.pressSector(2, 0));
    refused("on the gap after a sector", () => player.pointAt(at.left + 3, at.top + 4));
    refused("on the row between two", () => player.pointAt(at.left + 5, at.top + 3));
    refused("left of the disk", () => player.pointAt(at.left - 1, at.top + 4));
    refused("right of the disk", () => player.pointAt(39, at.top + 4));
    refused("above it", () => player.pointAt(at.left, 0));
    refused("below it", () => player.pointAt(at.left, 13));
  });
});

describe("the load command", () => {
  test("loads a disk afresh, which is also Start over, and asks for no cue", async () => {
    const player = await open();
    player.load(4);
    expect(player.cue).toBeNull();
    expect(player.state).toMatchObject({ disk: 4, written: 1, total: 32, row: 2, col: 4, width: 7, height: 5 });
    const fresh = player.screen();
    player.play("UU");
    expect(player.state.written).toBe(3);
    player.load(4);
    expect(player.state).toMatchObject({ disk: 4, written: 1, row: 2, col: 4, done: false });
    expect(player.screen()).toEqual(fresh);
  });

  test("of a disk that doesn't exist is ignored", async () => {
    const player = await open();
    player.load(4);
    player.play("U");
    const before = player.state;
    player.load(12);
    expect(player.state).toEqual(before);
  });
});

describe("Action", () => {
  test("on a disk not done is refused with bump", async () => {
    const player = await open();
    player.press("action");
    expect(player.cue).toBe("bump");
    expect(player.state).toMatchObject({ disk: 0, written: 1 });
  });

  test("on a done disk loads the next, and disk 12 leads back to disk 1", async () => {
    const player = await open();
    player.play(SOLUTIONS[0]!);
    player.press("action");
    expect(player.cue).toBeNull();
    expect(player.state).toMatchObject({ disk: 1, written: 1, done: false });

    player.load(11);
    player.play(SOLUTIONS[11]!);
    player.press("action");
    expect(player.state).toMatchObject({ disk: 0, written: 1 });
  });
});

describe("the state", () => {
  test("gives the head's free neighbours, the counts and done as the stroke goes", async () => {
    const player = await open();
    player.press("right");
    expect(player.state).toMatchObject({ row: 0, col: 1, written: 2, free: ["down", "right"] });
    player.press("down");
    expect(player.state).toMatchObject({ row: 1, col: 1, written: 3, free: ["down", "left", "right"] });
    player.load(11);
    expect(player.state).toMatchObject({ disk: 11, total: 47, width: 9, height: 6, left: 2, top: 1, free: ["up", "down", "left"] });
  });
});

describe("the screen", () => {
  test("draws disk 1 at its start: free [ ], bad ### dim, the head [@]", async () => {
    const player = await open();
    expect(player.screen()).toEqual([
      "",
      "",
      "",
      "          [@] [ ] [ ] [ ] [ ]",
      "",
      "          [ ] [ ] [ ] [ ] [ ]",
      "",
      "          [ ] [ ] [ ] ### [ ]",
      "",
      "          [ ] [ ] [ ] [ ] [ ]",
      "",
      "",
      "",
      "",
    ]);
    expect(player.attributes()).toEqual([
      "",
      "",
      "",
      ".............................",
      "",
      ".............................",
      "",
      "......................ddd....",
      "",
      ".............................",
      "",
      "",
      "",
      "",
    ]);
  });

  test("after three moves: the stroke in inverse, joined across and down, the head at its end", async () => {
    const player = await open();
    player.play("RRD");
    expect(player.screen()).toEqual([
      "",
      "",
      "",
      "                      [ ] [ ]",
      "                    ",
      "          [ ] [ ] [@] [ ] [ ]",
      "",
      "          [ ] [ ] [ ] ### [ ]",
      "",
      "          [ ] [ ] [ ] [ ] [ ]",
      "",
      "",
      "",
      "",
    ]);
    expect(player.attributes()).toEqual([
      "",
      "",
      "",
      "..........iiiiiiiiiii........",
      "...................i",
      ".............................",
      "",
      "......................ddd....",
      "",
      ".............................",
      "",
      "",
      "",
      "",
    ]);
  });

  test("holds only the characters a disk is drawn with", async () => {
    const player = await open();
    for (const [n, moves] of SOLUTIONS.entries()) {
      player.load(n);
      player.play(moves.slice(0, 5));
      expect(player.frame.rows.join(""), `disk ${n + 1}`).toMatch(/^[ [\]@#]*$/);
    }
  });
});

describe("the host", () => {
  test("steps nothing without input", async () => {
    const game = new Game(load);
    const player = await Player.open(game);
    const after = game.steps;
    const screen = player.screen();
    await new Promise((done) => setTimeout(done, 50));
    expect(game.steps).toBe(after);
    player.press("right");
    expect(game.steps).toBeGreaterThan(after);
    expect(player.screen()).not.toEqual(screen);
  });

  test("plays a thousand turns on one module without the arena filling", async () => {
    const player = await open();
    for (let turn = 0; turn < 500; turn++) {
      player.press("right");
      player.press("back");
    }
    expect(player.state).toMatchObject({ written: 1, row: 0, col: 0 });
  });

  test("opens again on disk 1, whatever was played", async () => {
    const game = new Game(load);
    const player = await Player.open(game);
    player.load(6);
    player.play("UU");
    const again = await game.open();
    expect(again.kind === "frame" && again.frame.state).toMatchObject({ disk: 0, written: 1 });
  });

  test("answers closed to a turn before it opens and after it closes, and steps nothing", async () => {
    const game = new Game(load);
    expect(game.turn({ press: ["up"] })).toEqual({ kind: "closed" });
    const opening = game.open();
    // gero.wasm still loading: the screen may already have the focus.
    expect(game.turn({ press: ["up"] })).toEqual({ kind: "closed" });
    expect((await opening).kind).toBe("frame");
    const steps = game.steps;
    game.close();
    expect(game.isOpen).toBe(false);
    expect(game.turn({ press: ["up"] })).toEqual({ kind: "closed" });
    expect(game.steps).toBe(steps);
  });

  test("makes no VM for an open that a close or a later open overtook", async () => {
    const game = new Game(load);
    const overtaken = game.open();
    game.close();
    expect(await overtaken).toEqual({ kind: "closed" });
    expect(game.isOpen).toBe(false);

    const first = game.open();
    const second = game.open();
    expect(await first).toEqual({ kind: "closed" });
    expect((await second).kind).toBe("frame");
    expect(game.isOpen).toBe(true);
  });

  test("forgets a fault when it closes", async () => {
    const game = new Game(load, { program: [{ name: "bad.gr", text: "def main()\nend\n" }], entry: "bad.gr" });
    expect((await game.open()).kind).toBe("fault");
    game.close();
    expect(game.turn({ press: ["up"] })).toEqual({ kind: "closed" });
  });
});

describe("a game that goes wrong", () => {
  const program = (text: string) => ({ program: [{ name: "bad.gr", text }], entry: "bad.gr" });
  const stopped = async (game: Game): Promise<GameFault> => {
    const opened = await game.open();
    if (opened.kind !== "fault") throw new Error("it opened");
    expect(game.isOpen).toBe(false);
    // It stays stopped: every turn says why, until it is opened again.
    expect(game.turn({ press: ["up"] })).toEqual(opened);
    return opened.fault;
  };

  test("says why a program doesn't build, as gero check does", async () => {
    const fault = await stopped(new Game(load, program("def main()\n  print 1 +\nend\n")));
    expect(fault.kind).toBe("build-failed");
    expect(fault.kind === "build-failed" && fault.diagnostics[0]).toMatchObject({ code: "E_SYNTAX_MISSING_TOKEN", file: "bad.gr", line: 2 });
  });

  test("stops at the cap when the program never draws", async () => {
    const fault = await stopped(new Game(load, { ...program("def main()\n  while true\n  end\nend\n"), turnCap: 20_000, sliceSteps: 4_096 }));
    expect(fault).toEqual({ kind: "cap", steps: 20_000 });
  });

  test("reports a fault and the address it was raised at", async () => {
    const fault = await stopped(new Game(load, program("@addr $FE04\n@volatile\nlet tick: u8\n\ndef main()\n  let zero = tick as i16\n  print 1 / zero\nend\n")));
    expect(fault).toMatchObject({ kind: "faulted", vector: 3 });
    expect(fault.kind === "faulted" && fault.ip).toBeGreaterThan(0x1200);
  });

  test("reports a program that ends", async () => {
    expect(await stopped(new Game(load, program("def main()\nend\n")))).toEqual({ kind: "halted" });
  });

  test("drops a module that trapped, and the next open loads a fresh one", async () => {
    let loads = 0;
    const game = new Game(async () => {
      loads++;
      const module = await load();
      if (loads === 1) {
        module.vmStep = () => {
          throw new WebAssembly.RuntimeError("unreachable");
        };
      }
      return module;
    });
    expect(await stopped(game)).toEqual({ kind: "trapped", fault: { kind: "trap", message: "unreachable" } });
    const again = await game.open();
    expect(again.kind).toBe("frame");
    expect(loads).toBe(2);
  });

  test("rejects an open when the module can't be fetched, and tries again on the next", async () => {
    let tries = 0;
    const game = new Game(async () => {
      if (++tries === 1) throw new ModuleLoadError("could not fetch /gero/gero-0.5.5.wasm");
      return load();
    });
    await expect(game.open()).rejects.toThrow(ModuleLoadError);
    expect((await game.open()).kind).toBe("frame");
    expect(tries).toBe(2);
  });
});
