import { Menu } from "@base-ui/react/menu";
import { memo, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from "react";
import { SCREEN_COLS, SCREEN_ROWS, Attr, rowRuns, type Frame, type KeyName, type Run } from "../../game/device";
import { useText } from "../../i18n/text";
import { Glyph } from "../icons/icon";
import "../desktop/apps/apps.css";
import "../desktop/menubar/menubar.css";
import { infoLine, statusWords, type Said } from "./describe";
import { gameText } from "./text";
import "./game.css";

export type GameViewProps = {
  /** The last frame the program drew, `null` until it has run (the screen is empty, the info line `-`). */
  frame: Frame | null;
  /** What the status says now, and how many turns have said it: a move that says the same again is heard again. */
  said: Said;
  turn: number;
  /** The game could not be loaded: the status says so. */
  failed?: boolean;
  /** A key the screen was given, a screen character pressed, a disk picked (from 0), Undo, Start over. */
  onPress: (key: KeyName) => void;
  onPointer: (cell: { col: number; row: number }) => void;
  onLoad: (disk: number) => void;
  onUndo: () => void;
  onStartOver: () => void;
  /** The window's own element (Esc closes from anywhere in it), and the screen, which takes the focus. */
  onRoot?: (element: HTMLDivElement | null) => void;
  screenRef?: RefObject<HTMLDivElement | null>;
  onEscape?: () => void;
};

/** The keys the screen plays: the arrows move, Backspace undoes, Enter and Space are the action (Enter on a done disk opens the next). */
const KEYS: Record<string, KeyName> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", Enter: "action", " ": "action", Backspace: "back" };

/** The classes of one attribute byte: inverse, dim, or both (the dim tone's block). */
const classOf = (attr: number) => `${attr & Attr.inverse ? "game-inv" : ""}${attr & Attr.dim ? " game-dim" : ""}`.trim();

/** A row of the screen, a span for each run of one attribute. It is drawn again only when what it holds changed (`same`). */
const ScreenRow = memo(
  function ScreenRow({ runs }: { runs: readonly Run[]; signature: string }) {
    return (
      <div className="game-row">
        {runs.map((run, index) => {
          const className = classOf(run.attr);
          return className ? (
            <span key={index} className={className}>
              {run.text}
            </span>
          ) : (
            run.text
          );
        })}
      </div>
    );
  },
  (before, after) => before.signature === after.signature,
);

const BLANK: readonly Run[] = [{ text: " ".repeat(SCREEN_COLS), attr: 0 }];
const signatureOf = (runs: readonly Run[]) => runs.map((run) => `${run.attr}:${run.text}`).join("|");

/**
 * Sectors' window, drawn from its props: the info line, the screen (40 by 14 characters of DOM text, a row each, hidden from screen
 * readers: the status says what it shows), the status, then the picker, Undo and Start over. `SectorsWindow` holds the game.
 */
export function GameView({ frame, said, turn, failed = false, onPress, onPointer, onLoad, onUndo, onStartOver, onRoot, screenRef, onEscape }: GameViewProps) {
  const t = useText(gameText);
  const grid = useRef<HTMLDivElement>(null);
  const own = useRef<HTMLDivElement>(null);
  const screen = screenRef ?? own;
  // A disk picked from the menu hands the keys to the screen as the menu closes; a menu closed with Esc gives the button its focus back.
  const picked = useRef(false);
  const [left, right] = infoLine(frame?.state ?? null, t);
  const disks = frame ? Array.from({ length: frame.state.disks }, (_, index) => index) : [];
  const open = frame?.state.disk ?? null;
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const rows = Array.from({ length: SCREEN_ROWS }, (_, y) => (frame ? rowRuns(frame, y) : BLANK));

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const key = KEYS[event.key];
    if (!key || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
    event.preventDefault();
    onPress(key);
  };

  // A press on a character: its column and row of the screen, from the rows' own box (the padding around them is no sector).
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const box = grid.current?.getBoundingClientRect();
    if (!box || box.width === 0 || box.height === 0 || (event.pointerType === "mouse" && event.button !== 0)) return;
    const col = Math.floor(((event.clientX - box.left) / box.width) * SCREEN_COLS);
    const row = Math.floor(((event.clientY - box.top) / box.height) * SCREEN_ROWS);
    if (col < 0 || col >= SCREEN_COLS || row < 0 || row >= SCREEN_ROWS) return;
    onPointer({ col, row });
  };

  // Esc closes the window from anywhere in it, but a menu's own Esc only closes the menu.
  const onRootKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Escape" || event.defaultPrevented || (event.target as Element).closest('[role="menu"]')) return;
    event.preventDefault();
    onEscape?.();
  };

  // A button pressed with the pointer hands the keys back to the screen; one pressed with the keyboard keeps the focus.
  const refocus = (event: { detail: number }) => {
    if (event.detail > 0) screen.current?.focus({ preventScroll: true });
  };

  const setRoot = (element: HTMLDivElement | null) => {
    setContainer(element);
    onRoot?.(element);
  };

  return (
    <div ref={setRoot} className="app-pane game" onKeyDown={onRootKey}>
      <div className="app-info">
        <span>{left}</span>
        <span>{right}</span>
      </div>
      <div className="game-body">
        <div ref={screen} className="game-screen" role="group" aria-label={t.screen} tabIndex={0} onKeyDown={onKeyDown} onPointerDown={onPointerDown}>
          <div ref={grid} className="game-rows" aria-hidden="true">
            {rows.map((runs, y) => (
              <ScreenRow key={y} runs={runs} signature={signatureOf(runs)} />
            ))}
          </div>
        </div>
        <div className="game-status" role="status">
          <span key={turn}>{failed ? t.noGame : statusWords(said, t)}</span>
        </div>
        <div className="game-row-buttons">
          <Menu.Root modal={false}>
            <Menu.Trigger className="app-button game-pick" disabled={open === null}>
              <span>{open === null ? "-" : t.pick(open + 1)}</span>
              <Glyph name="down" />
            </Menu.Trigger>
            <Menu.Portal container={container}>
              <Menu.Positioner className="menubar-positioner" align="start" sideOffset={2}>
                <Menu.Popup className="menubar-popup game-menu" finalFocus={() => (picked.current ? ((picked.current = false), screen.current) : true)}>
                  <Menu.RadioGroup value={String(open)} onValueChange={(value) => {
                      picked.current = true;
                      onLoad(Number(value));
                    }}>
                    {disks.map((disk) => (
                      <Menu.RadioItem key={disk} value={String(disk)} className="menubar-item" closeOnClick>
                        {disk === open ? <span aria-hidden="true" className="menubar-mark" /> : null}
                        {t.pick(disk + 1)}
                      </Menu.RadioItem>
                    ))}
                  </Menu.RadioGroup>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.Root>
          <span className="game-gap" />
          <button
            type="button"
            className="app-button"
            disabled={!frame}
            onClick={(event) => {
              onUndo();
              refocus(event);
            }}
          >
            {t.undo}
          </button>
          <button
            type="button"
            className="app-button"
            data-default=""
            onClick={(event) => {
              onStartOver();
              refocus(event);
            }}
          >
            {t.startOver}
          </button>
        </div>
      </div>
    </div>
  );
}
