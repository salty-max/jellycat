import { useEffect, useRef, type KeyboardEvent } from "react";
import { useWindows } from "../desktop/windows/store";
import { LegalNoticeText } from "./legal-notice";
import "../desktop/apps/apps.css";
import "../shell/shell.css";

/**
 * The legal notice's window: the notice in the page's language in a text window that scrolls, with the 1-bit scroll bar, as a project's
 * Readme window draws its README. It takes the focus, so the window's title bar shows it; Esc closes it.
 */
export function LegalWindow({ windowId }: { windowId: string }) {
  const doc = useRef<HTMLDivElement>(null);
  useEffect(() => doc.current?.focus({ preventScroll: true }), []);
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") useWindows.getState().close(windowId);
  };
  return (
    <div className="app-pane">
      <div ref={doc} className="app-doc" tabIndex={0} onKeyDown={onKeyDown}>
        <LegalNoticeText linkClassName="sh-lk" />
      </div>
    </div>
  );
}
