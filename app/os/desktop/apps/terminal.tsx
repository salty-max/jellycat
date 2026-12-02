import { useCallback, useEffect, useRef } from "react";
import { projectBySlug } from "../../../core/projects";
import type { Line } from "../../../core/shell";
import { commonText } from "../../../i18n/common";
import { useText } from "../../../i18n/text";
import { loadSamples } from "../../../lab/samples";
import { fullScreenViews } from "../../full-screen-views";
import { Shell, type ShellProps } from "../../shell/shell";
import { shellUiText } from "../../shell/text";
import { useWindows } from "../windows/store";
import { useDesktop } from "./context";
import { openBitmap, openLab, openProjectReadme, openSectors, openStudioReadme, openViewer } from "./launch";
import "./apps.css";

/**
 * The Terminal: the shell in a window. `open` opens the project's Info window, and `less` (or `more`) on a project's README opens its
 * Readme window, on `~/README` the studio's Readme window; any other file is printed, as `more` prints a file that fits. `view` on a project opens its Screenshots window. `gero` opens the Lab, `gero run <program>` opens it on that program and runs it; the unlisted `sectors` and `bitmap` open the game and Bitmap
 * (Bitmap's second door, having no desktop icon). `browse` is full screen inside the window.
 * Opened, or opened again, it puts the focus at its prompt.
 */
export function TerminalApp({ windowId }: { windowId: string }) {
  const { openProject } = useDesktop();
  // The line names the window it opened as its title bar does, in the page's language.
  const t = useText(shellUiText);
  const names = useText(commonText);
  const pane = useRef<HTMLDivElement>(null);
  // A second open (the icon, Jelly HD) brings the window forward and its prompt takes the focus, as a first open's does.
  const entered = useWindows((state) => (state.entered?.id === windowId ? state.entered.n : 0));
  useEffect(() => {
    if (entered > 0 && matchMedia("(hover: hover) and (pointer: fine)").matches) pane.current?.querySelector<HTMLElement>(".sh-input")?.focus({ preventScroll: true });
  }, [entered]);
  const onPage = useCallback<NonNullable<ShellProps["onPage"]>>(({ source }): readonly Line[] => {
    if (source.kind === "lines") return source.lines;
    if (source.kind === "studio") {
      openStudioReadme();
      return [[{ kind: "text", text: t.openedReadme(names.readme) }]];
    }
    const project = projectBySlug(source.slug);
    if (!project) return [];
    openProjectReadme(source.slug);
    return [[{ kind: "text", text: t.openedReadme(names.readmeTitle(project.name)) }]];
  }, [t, names]);
  const onView = useCallback((slug: string): readonly Line[] | null => {
    const project = projectBySlug(slug);
    if (!project) return null;
    openViewer(slug);
    return [[{ kind: "text", text: t.openedScreenshots(names.screenshotsTitle(project.name)) }]];
  }, [t, names]);
  const onOpenLab = useCallback((program: string | null, run: boolean): readonly Line[] => {
    openLab(program === null ? undefined : { program, run });
    return [[{ kind: "text", text: t.openedLab(names.lab) }]];
  }, [t, names]);
  const onOpenSectors = useCallback((): readonly Line[] => {
    openSectors();
    return [[{ kind: "text", text: t.openedSectors(names.sectors) }]];
  }, [t, names]);
  const onOpenBitmap = useCallback((): readonly Line[] => {
    openBitmap();
    return [[{ kind: "text", text: t.openedBitmap(names.bitmap) }]];
  }, [t, names]);
  const onLabPrograms = useCallback(async () => (await loadSamples()).map((program) => program.name), []);
  return (
    <div ref={pane} className="app-pane">
      <Shell onOpenProject={openProject} onPage={onPage} onView={onView} onOpenLab={onOpenLab} onOpenSectors={onOpenSectors} onOpenBitmap={onOpenBitmap} onLabPrograms={onLabPrograms} fullScreen={fullScreenViews} autoFocus />
    </div>
  );
}
