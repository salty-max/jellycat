import { projectBySlug } from "../../../core/projects";
import { BODY } from "../../bitmap/layout";
import { useLabRequests } from "../../lab/request";
import { desktopIcons } from "../surface/desktop-icons";
import { defaultColumns, gridOf } from "../surface/icon-grid";
import { framed, opening, zoomRect } from "../windows/geometry";
import { useWindows } from "../windows/store";
import type { FolderId, Target } from "./folder-model";

/** The window ids, one per thing: a second open of the same thing brings its window forward. */
export const ids = {
  bitmap: "bitmap",
  contact: "contact",
  folder: (id: FolderId) => `folder:${id}`,
  info: (slug: string) => `info:${slug}`,
  legal: "legal",
  readme: (slug: string) => `readme:${slug}`,
  sectors: "sectors",
  viewer: (slug: string) => `viewer:${slug}`,
};

const open = (options: Parameters<ReturnType<typeof useWindows.getState>["open"]>[0]) => useWindows.getState().open(options);

// Each window's size is its body's, the frame added (`framed`): the mockups' bodies, grown for the desktop's 28px type. No window
// stores a title: titles.ts names each one from its app and its props when it is drawn, in the page's language.
export const openFolder = (id: FolderId) =>
  open({ id: ids.folder(id), app: "folder", size: framed(580, 320), props: { folder: id } });

/** The Info window. Its height is the content's: the app sets it once drawn. */
export function openInfo(slug: string) {
  if (projectBySlug(slug)) open({ id: ids.info(slug), app: "info", size: framed(580, 300), props: { slug } });
}

export function openProjectReadme(slug: string) {
  if (projectBySlug(slug)) open({ id: ids.readme(slug), app: "project-readme", size: framed(700, 520), props: { slug } });
}

/** A project's screenshot viewer window. */
export function openViewer(slug: string) {
  if (projectBySlug(slug)) open({ id: ids.viewer(slug), app: "viewer", size: framed(600, 460), props: { slug } });
}

/**
 * The studio's Readme where the desktop starts it (geometry.ts `opening`): centred left of the icons' default columns, as tall as the
 * desktop less its margins, in the type the desktop has the room for. Opened by the visitor (its icon, Jelly HD, `less ~/README`) its text takes the
 * focus; the desktop's own start leaves the focus on the window, so no ring shows before the visitor has done anything.
 */
export function openStudioReadme({ focus = true }: { focus?: boolean } = {}) {
  const { desk } = useWindows.getState();
  // The icons are the same in either language: their count is what matters here.
  const at = opening(desk, defaultColumns(desktopIcons("en").length, gridOf(desk)));
  open({ app: "readme", size: { w: at.w, h: at.h }, at, props: { type: at.type, focusOnOpen: focus } });
}
export const openControlPanel = () => open({ app: "panel", size: framed(560, 240) });
export const openTerminal = () => open({ app: "terminal", size: framed(640, 320) });
/**
 * Opens or raises the Lab. With a program (`gero run`), the window picks it, and runs it when `run` says so, however open it is.
 * A plain open of a closed Lab drops a request nothing took (a window that failed to load); raising a Lab still loading keeps it.
 */
export function openLab(request?: { program: string; run: boolean }) {
  if (request) useLabRequests.getState().ask(request);
  else if (!Object.values(useWindows.getState().windows).some((window) => window.app === "lab")) useLabRequests.getState().ask(null);
  return open({ app: "lab", size: framed(780, 600) });
}

/** The Sectors window: the game. One window, opened again it comes to the front. */
export const openSectors = () => open({ id: ids.sectors, app: "sectors", size: framed(504, 588) });

/**
 * Bitmap, the paint app: one window, opened again it comes to the front. Its body holds the drawing at 4x where the room zoom fills has
 * it, and at 3x where it doesn't (the smallest desktop, 768x520); the window picks its scale again when it is resized (layout.ts).
 */
export function openBitmap() {
  const room = zoomRect(useWindows.getState().desk);
  const large = framed(BODY.large.w, BODY.large.h);
  return open({ id: ids.bitmap, app: "bitmap", size: large.w <= room.w && large.h <= room.h ? large : framed(BODY.small.w, BODY.small.h) });
}

/** The Contact window: the form. `/contact` opens it too (page-windows.ts). */
export const openContact = () => open({ id: ids.contact, app: "contact", size: framed(540, 440) });

/** The legal notice's window, a text window the size of a project's Readme's. `/legal-notice` opens it too (page-windows.ts). */
export const openLegal = () => open({ id: ids.legal, app: "legal", size: framed(700, 520) });

/** What the desktop starts with, on a first load, on Restart and when a window first crosses into the desktop's size: the studio's Readme alone. */
export const openDesktop = () => openStudioReadme({ focus: false });

/** Opens what an item or an icon stands for. `openProject` is the desktop's (it also moves the address). */
export function openTarget(target: Target, openProject: (slug: string) => void) {
  if (target.type === "folder") openFolder(target.id);
  else if (target.type === "project") openProject(target.slug);
  else if (target.app === "readme") openStudioReadme();
  else if (target.app === "terminal") openTerminal();
  else if (target.app === "lab") openLab();
  else if (target.app === "contact") openContact();
  else if (target.app === "sectors") openSectors();
  else if (target.app === "bitmap") openBitmap();
  else if (target.app === "legal") openLegal();
  else openControlPanel();
}

/** What a desktop icon opens, by the icon's id (`desktop-icons.ts`). */
export const ICON_TARGETS: Record<string, Target> = {
  hd: { type: "folder", id: "hd" },
  projects: { type: "folder", id: "projects" },
  readme: { type: "app", app: "readme" },
  terminal: { type: "app", app: "terminal" },
  lab: { type: "app", app: "lab" },
  contact: { type: "app", app: "contact" },
  sectors: { type: "app", app: "sectors" },
  trash: { type: "folder", id: "trash" },
};
