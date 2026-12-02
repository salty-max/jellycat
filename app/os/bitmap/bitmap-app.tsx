import { useEffect, useState, type ComponentType } from "react";
import { useText } from "../../i18n/text";
import "../desktop/apps/apps.css";
import { bitmapText } from "./text";

type BitmapComponent = ComponentType<{ windowId: string }>;
type Loader = () => Promise<BitmapComponent>;

// Bitmap's code (the window, its model, the PNG encoder) is a chunk of its own, loaded when the window opens: the desktop's chunk
// carries only its menu words, its commands' store and its sizes. A chunk that could not be loaded (the connection dropped, or an old
// page after a deploy) is said in the window, and the next window to open tries the download again.
let chunk: Promise<BitmapComponent> | null = null;
const loadChunk: Loader = () => (chunk ??= import("./bitmap-window").then((module) => module.BitmapWindow)).catch((error: unknown) => {
  chunk = null;
  throw error;
});

/** The registry's entry for Bitmap: the window's content, loaded when the window opens. `load` is for tests. */
export function BitmapApp({ windowId, load = loadChunk }: { windowId: string; load?: Loader }) {
  const t = useText(bitmapText);
  const [view, setView] = useState<{ Component: BitmapComponent } | "failed" | null>(null);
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
  if (view === "failed") return <p className="app-lab-failed">{t.noBitmap}</p>;
  return view ? <view.Component windowId={windowId} /> : null;
}
