import { useEffect, useState, type ComponentType } from "react";
import { useText } from "../../i18n/text";
import "../desktop/apps/apps.css";
import { gameText } from "./text";

type GameComponent = ComponentType<{ windowId: string }>;
type Loader = () => Promise<GameComponent>;

// Sectors' code (the window, its screen, the game's runner) is a chunk of its own, loaded when the window opens: the desktop's chunk
// doesn't carry it, and gero.wasm and the program only load once the window is there. A chunk that could not be loaded (the connection
// dropped, or an old page after a deploy) is said in the window, and the next window to open tries the download again.
let chunk: Promise<GameComponent> | null = null;
const loadChunk: Loader = () => (chunk ??= import("./game-window").then((module) => module.SectorsWindow)).catch((error: unknown) => {
  chunk = null;
  throw error;
});

/** The registry's entry for Sectors: the window's content, loaded when the window opens. `load` is for tests. */
export function SectorsApp({ windowId, load = loadChunk }: { windowId: string; load?: Loader }) {
  const t = useText(gameText);
  const [view, setView] = useState<{ Component: GameComponent } | "failed" | null>(null);
  useEffect(() => {
    let live = true;
    load().then(
      (Component) => live && setView({ Component }),
      () => live && setView("failed"),
    );
    return () => {
      live = false;
    };
  }, [load]);
  if (view === "failed") return <p className="app-lab-failed">{t.noGame}</p>;
  return view ? <view.Component windowId={windowId} /> : null;
}
