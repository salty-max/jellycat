// Jelly-OS's text device: what a Gero program sees of the game's window, and what the host reads back. It is ours, not gtx-16's:
// a 40 by 14 text screen and a page of registers, in the two places gero's memory map leaves to a host (region A, `$8000..$BDFF`,
// and the IO page, `$FE00..$FFFF`, plain RAM where no device claims them; gero's docs/isa.md).
//
//   $8000        the screen: 40 by 14 characters, a byte each (ASCII 32 to 126), row by row
//   $8230        an attribute for each character: bit 0 inverse, bit 1 dim
//   $FE00        the keys held: bit 0 up, 1 down, 2 left, 3 right, 4 action (Space, Enter), 5 back (Backspace), 6 pointer
//   $FE01        the keys pressed since the last turn, the same bits
//   $FE02 $FE03  the column and row (screen characters) the pointer pressed
//   $FE04        the host's step counter: bumped to start a turn
//   $FE05        "screen ready": the program sets it once the turn is drawn
//   $FE06        a cue the program asks for (1 step, 2 bump, 3 done); the host plays it and clears it
//   $FE07        a command from the window: load disk n, written n + 1 (0 none); the program clears it
//   $FE10 on     the state the window words: disk (from 0), disks, written, total, done, the head's row and column (from 0), its free
//                neighbours (the direction bits), the disk's width and height in sectors, and where it sits (its first column and row)
//
// A turn: the host writes the input block ($FE00 to $FE07: the keys, the pointer, the next count, "ready" 0), steps the VM until
// "screen ready" (app/game/run.ts), then reads the screen, the attributes, the cue and the state. Nothing steps without input.
// The screen holds no words: the window words the state in the page's language.
import type { Cue } from "../os/sound/cues";

export const SCREEN_COLS = 40;
export const SCREEN_ROWS = 14;
export const SCREEN_SIZE = SCREEN_COLS * SCREEN_ROWS;

/** Where the screen and its attributes start. */
export const SCREEN = 0x8000;
export const ATTRS = SCREEN + SCREEN_SIZE;

/** An attribute's bits. */
export const Attr = { inverse: 1, dim: 2 } as const;

/** The registers. */
export const Reg = {
  held: 0xfe00,
  pressed: 0xfe01,
  pointerCol: 0xfe02,
  pointerRow: 0xfe03,
  tick: 0xfe04,
  ready: 0xfe05,
  cue: 0xfe06,
  command: 0xfe07,
  state: 0xfe10,
} as const;

/** The input block the host writes each turn, `$FE00` to `$FE07`. */
const INPUT_SIZE = 8;
/** The state block, `$FE10` on. */
const STATE_SIZE = 12;
/** The registers the host reads back, `$FE00` to the state's end. */
const REGISTERS_SIZE = Reg.state + STATE_SIZE - Reg.held;

/** A key's bit in `$FE00` and `$FE01`; the four directions are also the free neighbours' bits in the state. */
export const Key = { up: 1, down: 2, left: 4, right: 8, action: 16, back: 32, pointer: 64 } as const;
export type KeyName = keyof typeof Key;

/** The cues the program asks for, by the number it writes in `$FE06`. */
export const CUE_CODES: Readonly<Record<number, Cue>> = { 1: "step", 2: "bump", 3: "done" };

/** The four directions a move can go, in the order of their bits. */
export const DIRECTIONS = ["up", "down", "left", "right"] as const;
export type Direction = (typeof DIRECTIONS)[number];

/** The state the program writes at `$FE10`. Rows, columns and the disk count from 0; the window adds 1 to say them. */
export interface GameState {
  disk: number;
  disks: number;
  written: number;
  total: number;
  done: boolean;
  /** The head's sector. */
  row: number;
  col: number;
  /** The head's free neighbours: where a move would go. */
  free: readonly Direction[];
  /** The disk's size in sectors. */
  width: number;
  height: number;
  /** The screen character the disk's first sector starts on. */
  left: number;
  top: number;
}

/** What a turn leaves on the device. */
export interface Frame {
  /** The screen's 14 rows of 40 characters. */
  rows: readonly string[];
  /** An attribute per character, row by row (`Attr`'s bits). */
  attrs: Uint8Array;
  state: GameState;
  /** The cue the program asked for, if any. */
  cue: Cue | null;
}

/** What the window sends in a turn: keys pressed (and held), a pointer press on a screen character, a disk to load. */
export interface Input {
  press?: readonly KeyName[];
  held?: readonly KeyName[];
  /** A screen character, column and row from 0. */
  pointer?: { col: number; row: number };
  /** Load disk n (from 0): the picker, and Start over with the disk open. */
  load?: number;
}

/** The two calls a device needs of a VM: GeroModule's, bound to its handle. */
export interface Memory {
  peek(addr: number, len: number): Uint8Array;
  poke(addr: number, bytes: Uint8Array): void;
}

const bits = (keys: readonly KeyName[] | undefined) => (keys ?? []).reduce((all, key) => all | Key[key], 0);
const byte = (n: number) => Math.max(0, Math.min(255, Math.trunc(n)));

/** Writes a turn's input block, with the step counter at `tick` and "screen ready" cleared. */
export function writeInput(memory: Memory, input: Input, tick: number): void {
  const block = new Uint8Array(INPUT_SIZE);
  const pressed = bits(input.press) | (input.pointer ? Key.pointer : 0);
  block[Reg.held - Reg.held] = bits(input.held);
  block[Reg.pressed - Reg.held] = pressed;
  block[Reg.pointerCol - Reg.held] = input.pointer ? byte(input.pointer.col) : 0;
  block[Reg.pointerRow - Reg.held] = input.pointer ? byte(input.pointer.row) : 0;
  block[Reg.tick - Reg.held] = tick & 0xff;
  block[Reg.ready - Reg.held] = 0;
  block[Reg.cue - Reg.held] = 0;
  block[Reg.command - Reg.held] = input.load === undefined ? 0 : byte(input.load + 1);
  memory.poke(Reg.held, block);
}

/** Whether the program has drawn the turn. */
export function isReady(memory: Memory): boolean {
  return memory.peek(Reg.ready, 1)[0] === 1;
}

/** The state block as the window reads it. */
export function decodeState(bytes: Uint8Array): GameState {
  const [disk, disks, written, total, done, row, col, free, width, height, left, top] = bytes;
  return {
    disk: disk!,
    disks: disks!,
    written: written!,
    total: total!,
    done: done === 1,
    row: row!,
    col: col!,
    free: DIRECTIONS.filter((d) => (free! & Key[d]) !== 0),
    width: width!,
    height: height!,
    left: left!,
    top: top!,
  };
}

/** A screen byte as the window draws it: a printable ASCII character, anything else a space. */
const glyph = (b: number) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : " ");

/** Reads the turn back: the screen, its attributes, the state and the cue; then clears the cue, which the host plays. */
export function readFrame(memory: Memory): Frame {
  const screen = memory.peek(SCREEN, SCREEN_SIZE * 2);
  const registers = memory.peek(Reg.held, REGISTERS_SIZE);
  const rows = Array.from({ length: SCREEN_ROWS }, (_, y) => Array.from(screen.subarray(y * SCREEN_COLS, (y + 1) * SCREEN_COLS), glyph).join(""));
  const cue = registers[Reg.cue - Reg.held]!;
  if (cue !== 0) memory.poke(Reg.cue, new Uint8Array(1));
  return {
    rows,
    attrs: screen.slice(SCREEN_SIZE),
    state: decodeState(registers.subarray(Reg.state - Reg.held)),
    cue: CUE_CODES[cue] ?? null,
  };
}

/** A run of characters with one attribute: how a row is drawn, a span each. */
export interface Run {
  text: string;
  attr: number;
}

/** Row `y` of a frame as runs of one attribute each. */
export function rowRuns(frame: Frame, y: number): Run[] {
  const runs: Run[] = [];
  const text = frame.rows[y] ?? "";
  for (let x = 0; x < text.length; x++) {
    const attr = frame.attrs[y * SCREEN_COLS + x]!;
    const last = runs.at(-1);
    if (last && last.attr === attr) last.text += text[x];
    else runs.push({ text: text[x]!, attr });
  }
  return runs;
}

/** The screen character a sector starts on, for a pointer press on it. */
export function sectorCell(state: GameState, row: number, col: number): { col: number; row: number } {
  return { col: state.left + col * 4, row: state.top + row * 2 };
}
