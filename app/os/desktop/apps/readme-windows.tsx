import { Component, Suspense, use, useDeferredValue, useEffect, useRef, type KeyboardEvent, type MouseEvent, type ReactNode, type RefObject } from "react";
import { loadReadme } from "../../../core/readme";
import { studioReadme, type Span, type TextFile } from "../../../core/studio";
import { studioRest } from "../../../core/studio-readme";
import { useLocale, type Locale } from "../../../i18n/locale";
import { commonText } from "../../../i18n/common";
import { useText } from "../../../i18n/text";
import { ReadmeBlocks } from "../../readme/readme-blocks";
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
  const locale = useLocale();
  const [name, ...lead] = studioReadme(locale);
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") useWindows.getState().close(windowId);
  };
  return (
    <div className="app-pane">
      <div ref={doc} className="app-doc app-studio" data-type={type} tabIndex={0} onKeyDown={onKeyDown}>
        <TextView file={[name]} className="app-studio-name" />
        <TextView file={lead} />
        <div className="app-studio-rest">
          <ReadmeBlocks blocks={studioRest(locale)} onOpenProject={openProject} linkClassName="sh-lk" />
        </div>
      </div>
    </div>
  );
}

// A link's press keeps the focus on the text, so the keys stay the window's.
const keepFocus = (event: MouseEvent) => event.preventDefault();

/** The README in a language, which suspends until its chunk arrives. */
function ReadmeLoaded({ slug, locale, onOpenProject }: { slug: string; locale: Locale; onOpenProject: (slug: string) => void }) {
  const loading = loadReadme(slug, locale);
  const blocks = loading ? use(loading) : undefined;
  return blocks ? <ReadmeBlocks blocks={blocks} onOpenProject={onOpenProject} linkClassName="sh-lk" onLinkMouseDown={keepFocus} /> : <div>-</div>;
}

/** Says so in the window when the README's chunk could not be fetched, until the language changes and the other chunk is tried. */
class Failed extends Component<{ children: ReactNode; message: string; locale: Locale }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidUpdate(previous: { locale: Locale }, before: { failed: boolean }) {
    // Only a failure already shown in another language: one caught in the switch's own render is the new language's, and stays.
    if (previous.locale !== this.props.locale && before.failed && this.state.failed) this.setState({ failed: false });
  }
  override render() {
    return this.state.failed ? <div>{this.props.message}</div> : this.props.children;
  }
}

/**
 * A project's README in a text window that scrolls, with the 1-bit scroll bar. It takes the focus, opened or opened again, so the
 * window's title bar shows it and the text has no ring of its own; Esc closes it. A link to another project opens that project's Info
 * window. When the language changes, the text in the old one stays, where it was scrolled, until the new one's chunk is in.
 */
export function ProjectReadme({ windowId, slug }: { windowId: string; slug: string }) {
  const { openProject } = useDesktop();
  const t = useText(commonText);
  const locale = useDeferredValue(useLocale());
  const doc = useRef<HTMLDivElement>(null);
  useEffect(() => doc.current?.focus({ preventScroll: true }), []);
  useFocusWhenEntered(windowId, doc);
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") useWindows.getState().close(windowId);
  };
  return (
    <div className="app-pane">
      <div ref={doc} className="app-doc" tabIndex={0} onKeyDown={onKeyDown}>
        <Failed message={t.readmeFailed} locale={locale}>
          <Suspense fallback={null}>
            <ReadmeLoaded slug={slug} locale={locale} onOpenProject={openProject} />
          </Suspense>
        </Failed>
      </div>
    </div>
  );
}
