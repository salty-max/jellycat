// Sectors on gero.wasm: the program built when the window opens, one VM, and a turn for each input.
//
// The module is the one the Lab ships (app/lab/gero.ts pins it). A turn is short (about a millisecond: the program draws a 40 by
// 14 screen and its attributes), so it runs on the main thread in one go, in slices of `SLICE_STEPS` instructions with a look at
// "screen ready" after each, and stops at `TURN_CAP` instructions, so a program that never draws can't freeze the page. Nothing
// steps between turns: the VM runs only when the window gives it input. What goes wrong is an outcome the window words (a build
// that failed, a fault, the cap, the module trapping), never an exception past it; only a module that can't be fetched rejects
// `open`, as the Lab's first Run does. A turn while the game isn't open (gero.wasm still loading, or the window gone) is `closed`.
import { GERO_WASM_URL } from "../lab/gero";
import { GeroModule, Status, StepReason, type SourceFile } from "../lab/module";
import { parseDiagnostics, type Diagnostic, type Fault } from "../lab/run";
import { isReady, readFrame, writeInput, type Frame, type Input, type Memory } from "./device";
import source from "./sectors.gr?raw";

/** The program: one file, its disks inside it. */
export const PROGRAM: readonly SourceFile[] = [{ name: "sectors.gr", text: source }];
export const ENTRY = "sectors.gr";

/** How many instructions a call to the module may retire before the host looks at "screen ready". */
export const SLICE_STEPS = 4_096;
/** Where a turn stops by itself, in instructions: the longest takes under 30,000. */
export const TURN_CAP = 250_000;

/** Why the game stopped. It stays stopped until it is opened again. */
export type GameFault =
  /** The program didn't build: gero's diagnostics, and the module's status for a build that failed with none. */
  | { kind: "build-failed"; diagnostics: Diagnostic[]; status: number }
  /** The VM raised a fault (`vector`, gero's docs/isa.md §6) at `ip`. */
  | { kind: "faulted"; ip: number; vector: number }
  /** The program ended, which Sectors never does. */
  | { kind: "halted" }
  /** A turn reached the cap without the program saying the screen was ready. */
  | { kind: "cap"; steps: number }
  /** The module trapped or refused a call; the next open starts a fresh instance. */
  | { kind: "trapped"; fault: Fault };

/**
 * What a turn leaves: the frame, and the instructions it took; or why the game stopped; or `closed`, for a turn while no VM is
 * open (before `open` has drawn, after `close`) and for an `open` that a `close` or a later `open` overtook. `closed` changes nothing.
 */
export type TurnOutcome = { kind: "frame"; frame: Frame; steps: number } | { kind: "fault"; fault: GameFault } | { kind: "closed" };

const CLOSED: TurnOutcome = { kind: "closed" };

/** A fault, thrown inside a turn and caught as its outcome. */
class FaultError extends Error {
  constructor(readonly fault: Extract<GameFault, { kind: "trapped" }>) {
    super(fault.kind);
  }
}

export interface GameOptions {
  sliceSteps?: number;
  turnCap?: number;
  /** Another program on the same device, for the tests. */
  program?: readonly SourceFile[];
  entry?: string;
}

/**
 * One game: a module instance (loaded on the first open and kept), a VM holding the built program, and the step counter. The
 * window makes one when it opens and closes it when it goes.
 */
export class Game {
  private module: GeroModule | null = null;
  private loading: Promise<GeroModule> | null = null;
  private handle = 0;
  private tick = 0;
  private stopped: GameFault | null = null;
  private retired = 0;
  /** Counts the opens and closes: an open finds out after its await whether it is still the latest. */
  private generation = 0;
  private readonly sliceSteps: number;
  private readonly turnCap: number;
  private readonly program: readonly SourceFile[];
  private readonly entry: string;

  constructor(
    private readonly load: () => Promise<GeroModule> = () => GeroModule.load(GERO_WASM_URL),
    options: GameOptions = {},
  ) {
    this.sliceSteps = options.sliceSteps ?? SLICE_STEPS;
    this.turnCap = options.turnCap ?? TURN_CAP;
    this.program = options.program ?? PROGRAM;
    this.entry = options.entry ?? ENTRY;
  }

  /** Instructions the VM has retired since the game opened: they grow only in a turn. */
  get steps(): number {
    return this.retired;
  }

  /** Whether a VM holds the program and takes turns. */
  get isOpen(): boolean {
    return this.handle !== 0 && this.stopped === null;
  }

  /**
   * Builds the program into a fresh VM and runs its first turn, which draws disk 1. Loads the module the first time (and again
   * after a trap); rejects when it can't (a `ModuleLoadError`), as nothing else does. Opening an open game starts it over. An open
   * that a `close` (the window gone while gero.wasm loaded) or a later open overtook makes no VM and answers `closed`.
   */
  async open(): Promise<TurnOutcome> {
    const generation = ++this.generation;
    const module = await this.instance();
    if (generation !== this.generation) return CLOSED;
    this.free();
    this.stopped = null;
    this.tick = 0;
    this.retired = 0;
    try {
      // The arena's inputs are the host's to drop: the last build's sources and every poke since.
      module.reset();
      module.putFiles(this.program);
      const built = module.build(this.entry, "gr");
      if (built.status !== Status.ok || !built.payload) {
        return this.stop({ kind: "build-failed", diagnostics: parseDiagnostics(built.diagnosticsJson), status: built.status });
      }
      this.handle = module.vmCreate();
      const loaded = module.vmLoad(this.handle, built.payload);
      if (loaded.status !== Status.ok) throw new FaultError({ kind: "trapped", fault: { kind: "image", status: loaded.status } });
      return this.run(module);
    } catch (error) {
      return this.trapped(error);
    }
  }

  /** One turn: writes the input, steps the VM until the program has drawn, and reads the frame back. */
  turn(input: Input): TurnOutcome {
    if (this.stopped) return { kind: "fault", fault: this.stopped };
    const module = this.module;
    if (!module || this.handle === 0) return CLOSED;
    try {
      module.reset();
      this.tick = (this.tick + 1) & 0xff;
      writeInput(this.memory(module), input, this.tick);
      return this.run(module);
    } catch (error) {
      return this.trapped(error);
    }
  }

  /** Frees the VM and forgets a fault; an open still loading the module makes none. The module stays loaded for the next open. */
  close(): void {
    this.generation++;
    this.stopped = null;
    this.free();
  }

  private free(): void {
    if (this.handle !== 0) this.module?.vmDestroy(this.handle);
    this.handle = 0;
  }

  private instance(): Promise<GeroModule> {
    if (this.module) return Promise.resolve(this.module);
    this.loading ??= this.load().then(
      (module) => (this.module = module),
      (error: unknown) => {
        this.loading = null;
        throw error;
      },
    );
    return this.loading;
  }

  private memory(module: GeroModule): Memory {
    const handle = this.handle;
    return { peek: (addr, len) => module.vmPeek(handle, addr, len), poke: (addr, bytes) => module.vmPoke(handle, addr, bytes) };
  }

  /** Steps until the program sets "screen ready", then reads the frame. */
  private run(module: GeroModule): TurnOutcome {
    const memory = this.memory(module);
    let steps = 0;
    while (!isReady(memory)) {
      if (steps >= this.turnCap) return this.stop({ kind: "cap", steps });
      const outcome = module.vmStep(this.handle, Math.min(this.sliceSteps, this.turnCap - steps));
      steps += outcome.steps;
      this.retired += outcome.steps;
      if (outcome.reason === StepReason.budget) continue;
      if (outcome.reason === StepReason.faulted) return this.stop({ kind: "faulted", ip: outcome.ip, vector: outcome.fault });
      if (outcome.reason === StepReason.halted) return this.stop({ kind: "halted" });
      throw new FaultError({ kind: "trapped", fault: { kind: "reason", reason: outcome.reason } });
    }
    return { kind: "frame", frame: readFrame(memory), steps };
  }

  private stop(fault: GameFault): TurnOutcome {
    this.stopped = fault;
    this.free();
    return { kind: "fault", fault };
  }

  /** A trap (say a stack overflow in the module) leaves the instance in an unknown state: drop it, and the next open loads afresh. */
  private trapped(error: unknown): TurnOutcome {
    const fault: GameFault =
      error instanceof FaultError ? error.fault : { kind: "trapped", fault: { kind: "trap", message: error instanceof Error ? error.message : String(error) } };
    this.handle = 0;
    this.module = null;
    this.loading = null;
    this.stopped = fault;
    return { kind: "fault", fault };
  }
}
