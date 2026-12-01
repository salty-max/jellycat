import { useLayoutEffect, useRef, type KeyboardEvent } from "react";
import { projectBySlug, projectIn } from "../../../core/projects";
import { commonText } from "../../../i18n/common";
import { useLocale } from "../../../i18n/locale";
import { LargeIcon } from "../../icons/icon";
import { desktopText } from "../text";
import { CHROME } from "../windows/geometry";
import { useWindows } from "../windows/store";
import { openProjectReadme, openViewer } from "./launch";
import "./apps.css";

const host = (url: string) => url.replace(/^https?:\/\//, "");
const address = (url: string) =>
  url === "-" ? (
    "-"
  ) : (
    <a href={url} target="_blank" rel="noopener">
      {host(url)}
    </a>
  );

// The window's frame around its body (geometry.ts `CHROME`) and the body's 10px padding above and below.
const FRAME = CHROME.h + 20;
const MARGIN = 8;

/**
 * A project's Info window: its icon, name and kind; Stack, Link, Source and Screenshots; the description; and Open Readme, the
 * default button, which Enter presses too. The window is as tall as this is, so the app sets it once drawn, and again in another
 * language.
 */
export function ProjectInfo({ windowId, slug }: { windowId: string; slug: string }) {
  const locale = useLocale();
  const found = projectBySlug(slug);
  // The kind and the description in the page's language; the name, the stack and the addresses are names.
  const project = found && projectIn(found, locale);
  const t = desktopText[locale];
  const common = commonText[locale];
  const root = useRef<HTMLDivElement>(null);
  const focused = useRef(false);
  const collapsed = useWindows((state) => state.windows[windowId]?.collapsed ?? false);
  // The language the sheet was last measured in.
  const measured = useRef<string | null>(null);

  // The window is as tall as the sheet: set when it opens, and again when the language changes its words. A folded window's sheet has
  // no height: one folded across a switch is measured when it unfolds (and only then: an unfold alone keeps the size it had).
  useLayoutEffect(() => {
    const element = root.current;
    const { windows, desk, resizeTo, moveTo } = useWindows.getState();
    const win = windows[windowId];
    if (!element || !win || collapsed || measured.current === locale) return;
    measured.current = locale;
    const height = element.offsetHeight + FRAME;
    resizeTo(windowId, win.w, height);
    if (win.y + height > desk.h - MARGIN) moveTo(windowId, win.x, Math.max(0, desk.h - height - MARGIN));
    // On open only, the focus goes on the sheet itself, so Enter reaches it without a button taking it (the window's own focus would
    // sit outside).
    if (focused.current) return;
    focused.current = true;
    element.focus({ preventScroll: true });
  }, [windowId, locale, collapsed]);

  if (!project) return null;
  const pictures = project.screenshots.length;
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Enter" || (event.target as HTMLElement).closest("button, a")) return;
    event.preventDefault();
    openProjectReadme(slug);
  };

  return (
    <div ref={root} className="app-sheet" tabIndex={-1} onKeyDown={onKeyDown}>
      <div className="app-ihead">
        {/* 16 rows (48px) beside the two 32px lines, so centring it leaves 8px above and below: whole pixels. */}
        <LargeIcon name="app" rows={16} inverted className="app-icon" />
        <div className="app-head-text">
          <p>{project.name}</p>
          <p className="app-dim">{project.kind}</p>
        </div>
      </div>
      <div className="app-rule" />
      <div className="app-kv">
        <span className="app-dim">{common.stack}</span>
        <span>{project.stack}</span>
        <span className="app-dim">{common.link}</span>
        <span>{address(project.link)}</span>
        <span className="app-dim">{common.source}</span>
        <span>{address(project.source)}</span>
        {pictures > 0 && (
          <>
            <span className="app-dim app-center">{common.screenshots}</span>
            <span className="app-pics">
              {common.pictures(pictures)}
              <button type="button" className="app-button" onClick={() => openViewer(slug)}>
                {t.viewPictures}
              </button>
            </span>
          </>
        )}
      </div>
      <div className="app-rule" />
      <p>{project.description}</p>
      <div className="app-actions">
        <button type="button" className="app-button" data-default="" onClick={() => openProjectReadme(slug)}>
          {t.openReadme}
        </button>
      </div>
    </div>
  );
}
