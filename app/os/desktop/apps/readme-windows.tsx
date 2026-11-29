import { useEffect, useMemo, useRef, type KeyboardEvent, type RefObject } from "react";
import { README, type Span, type TextFile } from "../../../core/studio";
import { STUDIO_REST } from "../../../core/studio-readme";
import { ReadmeBlocks } from "../../readme/readme-blocks";
import { ShellContext } from "../../shell/context";
import { Readme } from "../../shell/output";
import "../../shell/shell.css";
import type { StudioType } from "../windows/geometry";
import { useWindows } from "../windows/store";
import { useDesktop } from "./context";
import "./apps.css";

/** A text file as lines of spans: a link (an address, the e-mail) is underlined. */
export function TextView({ file, className }: { file: TextFile; className?: string }) {
  const span = (part: Span, index: number) =>
    typeof part === "string" ? (
      part
    ) : (
      <a key={index} href={part.href} {...(part.href.startsWith("https://") ? { target: "_blank", rel: "noopener" } : {})}>
        {part.text}
      </a>
    );
  return (
    <div className={className ? `app-txt ${className}` : "app-txt"}>
      {file.map((line, index) => (
        <div key={index}>{line.length ? line.map(span) : " "}</div>
      ))}
    </div>
  );
}

/**
 * A text window's text takes the focus when its window is opened again while it is open (a Readme brought forward by its icon, `less`
 * or Open Readme), before the window's frame would. Only an open after this mount counts: a count left from an earlier window of the
 * same id doesn't.
 */
function useFocusWhenEntered(windowId: string, text: RefObject<HTMLElement | null>) {
  const entered = useWindows((state) => (state.entered?.id === windowId ? state.entered.n : 0));
  const atMount = useRef(entered);
  useEffect(() => {
    if (entered !== atMount.current) text.current?.focus({ preventScroll: true });
  }, [entered, text]);
}

/**
 * The studio's Readme, as the shell's `~/README` is: its lead (`app/core/studio.ts`), the studio's name drawn large, which the desktop's
 * opening composition leads with, then its rest (`app/content/studio.md`) drawn as a project's README is, in a text window that
 * scrolls. `type` is the lead's size (geometry.ts `STUDIO_TYPE`): the composition picks the compact one on a short or narrow desktop.
 * Opened by the composition it leaves the focus to Projects; opened from its icon or by `less`, or opened again so, it takes it, as a
 * project's Readme window does. Esc closes it.
 */
export function StudioReadme({ windowId, type = "large", focusOnOpen = false }: { windowId: string; type?: StudioType; focusOnOpen?: boolean }) {
  const { openProject } = useDesktop();
  const doc = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (focusOnOpen) doc.current?.focus({ preventScroll: true });
  }, [focusOnOpen]);
  useFocusWhenEntered(windowId, doc);
  const [name, ...lead] = README;
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") useWindows.getState().close(windowId);
  };
  return (
    <div className="app-pane">
      <div ref={doc} className="app-doc app-studio" data-type={type} tabIndex={0} onKeyDown={onKeyDown}>
        <TextView file={[name]} className="app-studio-name" />
        <TextView file={lead} />
        <div className="app-studio-rest">
          <ReadmeBlocks blocks={STUDIO_REST} onOpenProject={openProject} linkClassName="sh-lk" />
        </div>
      </div>
    </div>
  );
}

/**
 * A project's README in a text window that scrolls, with the 1-bit scroll bar. It takes the focus, opened or opened again, so the
 * window's title bar shows it and the text has no ring of its own; Esc closes it. A link to another project opens that project's Info
 * window.
 */
export function ProjectReadme({ windowId, slug }: { windowId: string; slug: string }) {
  const { openProject } = useDesktop();
  const doc = useRef<HTMLDivElement>(null);
  useEffect(() => doc.current?.focus({ preventScroll: true }), []);
  useFocusWhenEntered(windowId, doc);
  // The README's links run the shell's `open <slug>`: here that opens the project.
  const context = useMemo(
    () => ({
      run: (line: string) => {
        const match = /^open (\S+)$/.exec(line);
        if (match) openProject(match[1]);
      },
      settled: () => {},
    }),
    [openProject],
  );
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") useWindows.getState().close(windowId);
  };
  return (
    <div className="app-pane">
      <div ref={doc} className="app-doc" tabIndex={0} onKeyDown={onKeyDown}>
        <ShellContext.Provider value={context}>
          <Readme slug={slug} />
        </ShellContext.Provider>
      </div>
    </div>
  );
}
