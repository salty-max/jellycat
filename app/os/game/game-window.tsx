import { useCallback, useEffect, useRef, useState } from "react";
import { Game, type TurnOutcome } from "../../game/run";
import type { Frame, Input } from "../../game/device";
import { selectActive, useWindows } from "../desktop/windows/store";
import { playCue } from "../sound/sound";
import { said as saying, type Said } from "./describe";
import { GameView } from "./game-view";

/**
 * Sectors' window: it opens the game when it mounts (gero.wasm and the program load then) and frees it when it goes. Every turn is the
 * program's: the window sends the key, the screen character or the disk, and draws the frame the program leaves, plays the cue it asks
 * for (only for a turn a key or a press made) and says where the head stands. Nothing is stored: a page load starts at disk 1.
 */
export function SectorsWindow({ windowId, makeGame = () => new Game() }: { windowId: string; makeGame?: () => Game }) {
  const [game] = useState(makeGame);
  const [frame, setFrame] = useState<Frame | null>(null);
  const [said, setSaid] = useState<Said>(null);
  const [turn, setTurn] = useState(0);
  const [failed, setFailed] = useState(false);
  const alive = useRef(true);
  const stopped = useRef(false);
  const screen = useRef<HTMLDivElement>(null);

  /** What a turn left: a frame to draw (and, for one the visitor made, to say and to play), or the reason the game stopped. */
  const apply = useCallback((outcome: TurnOutcome, byVisitor: boolean) => {
    if (outcome.kind === "closed" || !alive.current) return;
    if (outcome.kind === "fault") {
      stopped.current = true;
      setSaid({ kind: "stopped", fault: outcome.fault });
      setTurn((n) => n + 1);
      return;
    }
    stopped.current = false;
    setFrame(outcome.frame);
    if (!byVisitor) {
      setSaid(null);
      return;
    }
    if (outcome.frame.cue) playCue(outcome.frame.cue);
    setSaid(saying(outcome.frame.state));
    setTurn((n) => n + 1);
  }, []);

  /** Builds the program and draws disk 1 (or `disk`, once built): on mount, and again for a Start over after a failure. */
  const start = useCallback(
    async (disk = 0, byVisitor = false) => {
      setFailed(false);
      try {
        const outcome = await game.open();
        if (!alive.current) return;
        // On mount nothing is announced; a reload the visitor asked for (Start over, a pick after a fault) says where the head stands.
        apply(outcome, byVisitor && disk === 0);
        if (disk > 0 && outcome.kind === "frame") apply(game.turn({ load: disk }), byVisitor);
      } catch {
        // gero.wasm could not be fetched: the next Start over (or the next window) tries again.
        if (alive.current) setFailed(true);
      }
    },
    [game, apply],
  );

  useEffect(() => {
    alive.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void start();
    return () => {
      alive.current = false;
      game.close();
    };
  }, [game, start]);

  // On mount, and on a second open of this window (the store counts it in `entered`): the screen takes the focus, so the arrows play at
  // once. A first mount takes it only if this is still the window in front, as the code arrives a moment after the window opens.
  const entered = useWindows((state) => (state.entered?.id === windowId ? state.entered.n : 0));
  const mounted = useRef(false);
  useEffect(() => {
    const first = !mounted.current && selectActive(useWindows.getState()) === windowId;
    mounted.current = true;
    if ((first || entered > 0) && screen.current && !screen.current.contains(document.activeElement)) screen.current.focus({ preventScroll: true });
  }, [entered, windowId]);

  const send = (input: Input) => apply(game.turn(input), true);
  const diskNow = frame?.state.disk ?? 0;
  const startOver = () => {
    // A game that stopped (or never loaded) is opened again, on the disk it was on; any other reloads the disk.
    if (stopped.current || failed || !frame) void start(diskNow, true);
    else send({ load: diskNow });
  };

  return (
    <GameView
      frame={frame}
      said={said}
      turn={turn}
      failed={failed}
      onPress={(key) => send({ press: [key] })}
      onPointer={(pointer) => send({ pointer })}
      onLoad={(disk) => (stopped.current ? void start(disk, true) : send({ load: disk }))}
      onUndo={() => send({ press: ["back"] })}
      onStartOver={startOver}
      screenRef={screen}
      onEscape={() => useWindows.getState().close(windowId)}
    />
  );
}
