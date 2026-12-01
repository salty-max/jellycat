// What the window says of the game's state, from the device's registers (app/game/device.ts): the info line, the status a screen
// reader hears after a move, and the plain line for a game that stopped. Kept as data and worded when drawn, so it follows the switch.
import type { Direction, GameState } from "../../game/device";
import type { GameFault } from "../../game/run";
import { address } from "../../lab/run";
import type { GameWords } from "./text";

/** What the status holds: where the head is after a move, a disk written, or why the game stopped. Nothing until a move. */
export type Said = { kind: "at"; row: number; col: number; free: readonly Direction[] } | { kind: "done" } | { kind: "stopped"; fault: GameFault } | null;

/** The info line's two sides: the disk and the count, `-` and `-` until the program has run. */
export function infoLine(state: GameState | null, t: GameWords): [string, string] {
  if (!state) return ["-", "-"];
  return [t.disk(state.disk + 1, state.disks), t.written(state.written, state.total)];
}

/** What the status says after a move: a done disk, or the head's row and column (from 1) and where it can go. */
export function said(state: GameState): Said {
  if (state.done) return { kind: "done" };
  return { kind: "at", row: state.row + 1, col: state.col + 1, free: state.free };
}

/** A game that stopped, plainly: the Lab's words for the same ends. */
export function faultWords(fault: GameFault, t: GameWords): string {
  switch (fault.kind) {
    case "build-failed":
      return t.buildFailed;
    case "faulted":
      return t.faulted(address(fault.ip));
    case "halted":
      return t.halted;
    case "cap":
      return t.capped;
    case "trapped":
      return t.trapped;
  }
}

/** The status's words. */
export function statusWords(said: Said, t: GameWords): string {
  if (!said) return "";
  if (said.kind === "done") return t.diskWritten;
  if (said.kind === "stopped") return faultWords(said.fault, t);
  const names: Record<Direction, string> = { up: t.up, down: t.down, left: t.left, right: t.right };
  const free = said.free.length ? t.free(said.free.map((direction) => names[direction]).join(", ")) : t.freeNone;
  return `${t.at(said.row, said.col)} ${free}`;
}
