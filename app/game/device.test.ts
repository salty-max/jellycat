// The device's host side on a plain 64 KB memory, no VM: the input block, the frame read back, the runs a row is drawn in.
import { describe, expect, test } from "vitest";
import { CUE_NAMES, CUES } from "../os/sound/cues";
import { ATTRS, Attr, CUE_CODES, decodeState, Key, readFrame, Reg, rowRuns, SCREEN, SCREEN_COLS, sectorCell, writeInput, type Memory } from "./device";

function memory(): Memory & { ram: Uint8Array } {
  const ram = new Uint8Array(0x10000);
  return {
    ram,
    peek: (addr, len) => ram.slice(addr, addr + len),
    poke: (addr, bytes) => ram.set(bytes, addr),
  };
}

describe("the map", () => {
  test("puts the screen, its attributes and the registers where the program reads them", () => {
    expect(SCREEN).toBe(0x8000);
    expect(ATTRS).toBe(0x8230);
    expect(Reg).toEqual({ held: 0xfe00, pressed: 0xfe01, pointerCol: 0xfe02, pointerRow: 0xfe03, tick: 0xfe04, ready: 0xfe05, cue: 0xfe06, command: 0xfe07, state: 0xfe10 });
    expect(Key).toEqual({ up: 1, down: 2, left: 4, right: 8, action: 16, back: 32, pointer: 64 });
  });

  test("names each cue the program asks for after a cue the sound plays", () => {
    expect(CUE_CODES).toEqual({ 1: "step", 2: "bump", 3: "done" });
    for (const cue of Object.values(CUE_CODES)) {
      expect(CUE_NAMES).toContain(cue);
      expect(CUES[cue].length).toBeGreaterThan(0);
    }
  });
});

describe("the input block", () => {
  test("holds the keys, the pointer, the count, a cleared ready and cue, and the command as n + 1", () => {
    const m = memory();
    m.ram.fill(0xaa, Reg.held, Reg.state + 12);
    writeInput(m, { press: ["left", "back"], held: ["left"], pointer: { col: 12, row: 5 }, load: 3 }, 7);
    expect([...m.ram.subarray(Reg.held, Reg.command + 1)]).toEqual([Key.left, Key.left | Key.back | Key.pointer, 12, 5, 7, 0, 0, 4]);
    // The block is all it writes: the state is the program's.
    expect(m.ram.subarray(Reg.command + 1, Reg.state + 12).every((b) => b === 0xaa)).toBe(true);
  });

  test("is all zeros but the count for a turn with nothing in it, and the count wraps at 256", () => {
    const m = memory();
    writeInput(m, {}, 256 + 3);
    expect([...m.ram.subarray(Reg.held, Reg.command + 1)]).toEqual([0, 0, 0, 0, 3, 0, 0, 0]);
  });
});

describe("a frame", () => {
  test("reads the screen as rows of text, any byte outside ASCII 32 to 126 a space, with its attributes", () => {
    const m = memory();
    m.ram.set(new TextEncoder().encode("[@] [ ]"), SCREEN + 3 * SCREEN_COLS + 2);
    m.ram[SCREEN] = 0;
    m.ram[SCREEN + 1] = 200;
    m.ram.fill(Attr.inverse, ATTRS + 3 * SCREEN_COLS + 6, ATTRS + 3 * SCREEN_COLS + 9);
    const frame = readFrame(m);
    expect(frame.rows).toHaveLength(14);
    expect(frame.rows.every((row) => row.length === 40)).toBe(true);
    expect(frame.rows[0]!.slice(0, 2)).toBe("  ");
    expect(frame.rows[3]!.trimEnd()).toBe("  [@] [ ]");
    expect(rowRuns(frame, 3)).toEqual([
      { text: "  [@] ", attr: 0 },
      { text: "[ ]", attr: Attr.inverse },
      { text: " ".repeat(31), attr: 0 },
    ]);
  });

  test("decodes the state, the free neighbours from their bits", () => {
    const state = decodeState(new Uint8Array([2, 12, 13, 35, 0, 1, 4, Key.up | Key.right, 8, 5, 4, 2]));
    expect(state).toEqual({ disk: 2, disks: 12, written: 13, total: 35, done: false, row: 1, col: 4, free: ["up", "right"], width: 8, height: 5, left: 4, top: 2 });
    expect(decodeState(new Uint8Array([0, 12, 35, 35, 1, 0, 0, 0, 8, 5, 4, 2])).done).toBe(true);
  });

  test("takes the cue the program asked for and clears it, so the host plays it once", () => {
    const m = memory();
    m.ram[Reg.cue] = 3;
    expect(readFrame(m).cue).toBe("done");
    expect(m.ram[Reg.cue]).toBe(0);
    expect(readFrame(m).cue).toBeNull();
    m.ram[Reg.cue] = 9;
    expect(readFrame(m).cue).toBeNull();
  });
});

test("a sector's first screen character is 4 columns and 2 rows a sector from the disk's corner", () => {
  const state = decodeState(new Uint8Array([0, 12, 1, 19, 0, 0, 0, 0, 5, 4, 10, 3]));
  expect(sectorCell(state, 0, 0)).toEqual({ col: 10, row: 3 });
  expect(sectorCell(state, 2, 3)).toEqual({ col: 22, row: 7 });
});
