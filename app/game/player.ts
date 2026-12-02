// A headless player for Sectors, for the tests: it drives a Game with keys, pointer presses and commands, as the window will, and
// reads the screen back as text, its attributes as a letter a character. Nothing in the app imports it.
import type { Cue } from "../os/sound/cues";
import { Attr, SCREEN_COLS, sectorCell, type Frame, type GameState, type Input, type KeyName } from "./device";
import type { Game, TurnOutcome } from "./run";

/** A solution's letters as the keys they press. */
const MOVES: Readonly<Record<string, KeyName>> = { U: "up", D: "down", L: "left", R: "right" };

/** An attribute as a letter: `.` plain, `i` inverse, `d` dim, `b` both. */
const ATTR_LETTERS = [".", "i", "d", "b"];

export class Player {
  private current: Frame | null = null;
  /** The instructions the last turn took. */
  lastSteps = 0;

  private constructor(readonly game: Game) {}

  /** Opens the game and takes its first frame. */
  static async open(game: Game): Promise<Player> {
    const player = new Player(game);
    player.take(await game.open());
    return player;
  }

  get frame(): Frame {
    if (!this.current) throw new Error("no frame yet");
    return this.current;
  }

  get state(): GameState {
    return this.frame.state;
  }

  /** The cue the last turn asked for. */
  get cue(): Cue | null {
    return this.frame.cue;
  }

  /** One turn with any input. */
  turn(input: Input): Frame {
    return this.take(this.game.turn(input));
  }

  press(...keys: KeyName[]): Frame {
    return this.turn({ press: keys });
  }

  /** A turn per letter of a solution; the cue each asked for. */
  play(moves: string): (Cue | null)[] {
    return [...moves].map((letter) => {
      const key = MOVES[letter];
      if (!key) throw new Error(`not a move: ${letter}`);
      return this.press(key).cue;
    });
  }

  /** A pointer press on the screen character at (col, row). */
  pointAt(col: number, row: number): Frame {
    return this.turn({ pointer: { col, row } });
  }

  /** A pointer press on a sector, on its `offset`th character (0 to 2). */
  pressSector(row: number, col: number, offset = 1): Frame {
    const cell = sectorCell(this.state, row, col);
    return this.pointAt(cell.col + offset, cell.row);
  }

  /** The load command: disk n, from 0. */
  load(n: number): Frame {
    return this.turn({ load: n });
  }

  /** The screen as text, a line a row, each cut after its last character or attribute. */
  screen(): string[] {
    return this.frame.rows.map((row, y) => row.slice(0, this.used(y)));
  }

  /** The attributes, a letter a character, each row cut as `screen` cuts it. */
  attributes(): string[] {
    const { attrs } = this.frame;
    return this.frame.rows.map((_, y) => Array.from({ length: this.used(y) }, (_, x) => ATTR_LETTERS[attrs[y * SCREEN_COLS + x]! & (Attr.inverse | Attr.dim)]).join(""));
  }

  /** How much of row `y` shows: up to its last character that isn't a plain space. */
  private used(y: number): number {
    const { rows, attrs } = this.frame;
    let x = SCREEN_COLS;
    while (x > 0 && rows[y]![x - 1] === " " && attrs[y * SCREEN_COLS + x - 1] === 0) x--;
    return x;
  }

  private take(outcome: TurnOutcome): Frame {
    if (outcome.kind !== "frame") throw new Error(`no frame: ${JSON.stringify(outcome)}`);
    this.current = outcome.frame;
    this.lastSteps = outcome.steps;
    return outcome.frame;
  }
}
