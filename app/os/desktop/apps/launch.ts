import { LEGAL_TITLE } from "../../../core/pages";
import { projectBySlug } from "../../../core/projects";
import { useLabRequests } from "../../lab/request";
import { CHROME, framed, ICON_COLUMN, opening, studioBody } from "../windows/geometry";
import { useWindows } from "../windows/store";
import { FOLDER_TITLES, type FolderId, type Target } from "./folder-model";

/** The window ids, one per thing: a second open of the same thing brings its window forward. */
export const ids = {
  contact: "contact",
  folder: (id: FolderId) => `folder:${id}`,
  info: (slug: string) => `info:${slug}`,
  legal: "legal",
  readme: (slug: string) => `readme:${slug}`,
  viewer: (slug: string) => `viewer:${slug}`,
};

const open = (options: Parameters<ReturnType<typeof useWindows.getState>["open"]>[0]) => useWindows.getState().open(options);

// Each window's size is its body's, the frame added (`framed`): the mockups' bodies, grown for the desktop's 28px type.
export const openFolder = (id: FolderId) =>
  open({ id: ids.folder(id), app: "folder", title: FOLDER_TITLES[id], size: framed(580, 320), props: { folder: id } });

/** The Info window. Its height is the content's: the app sets it once drawn. */
export function openInfo(slug: string) {
  const project = projectBySlug(slug);
  if (project) open({ id: ids.info(slug), app: "info", title: `${project.name} Info`, size: framed(580, 300), props: { slug } });
}

export function openProjectReadme(slug: string) {
  const project = projectBySlug(slug);
  if (project) open({ id: ids.readme(slug), app: "project-readme", title: `${project.name} Readme`, size: framed(700, 520), props: { slug } });
}

/** A project's screenshot viewer window. */
export function openViewer(slug: string) {
  const project = projectBySlug(slug);
  if (project) open({ id: ids.viewer(slug), app: "viewer", title: `${project.name} Screenshots`, size: framed(600, 460), props: { slug } });
}

/** The studio's Readme, in its large type, as wide as its lead's longest line (geometry.ts `studioBody`) when the desktop has the room left of the icon column. It takes the focus. */
export function openStudioReadme() {
  const body = studioBody("large", Math.max(0, useWindows.getState().desk.w - ICON_COLUMN - 2 * 8 - CHROME.w));
  open({ app: "readme", title: "Readme", size: framed(body.w, body.h), props: { focusOnOpen: true } });
}
export const openControlPanel = () => open({ app: "panel", title: "Control Panel", size: framed(560, 196) });
export const openTerminal = () => open({ app: "terminal", title: "Terminal", size: framed(640, 320) });
/**
 * Opens or raises the Lab. With a program (`gero run`), the window picks it, and runs it when `run` says so, however open it is.
 * A plain open of a closed Lab drops a request nothing took (a window that failed to load); raising a Lab still loading keeps it.
 */
export function openLab(request?: { program: string; run: boolean }) {
  if (request) useLabRequests.getState().ask(request);
  else if (!Object.values(useWindows.getState().windows).some((window) => window.app === "lab")) useLabRequests.getState().ask(null);
  return open({ app: "lab", title: "Lab", size: framed(780, 600) });
}

/** The Contact window: the form. `/contact` opens it too (page-windows.ts). */
export const openContact = () => open({ id: ids.contact, app: "contact", title: "Contact", size: framed(540, 440) });

/** The Mentions légales window, a text window the size of a project's Readme's. `/mentions-legales` opens it too (page-windows.ts). */
export const openLegal = () => open({ id: ids.legal, app: "legal", title: LEGAL_TITLE, titleLang: "fr", size: framed(700, 520) });

/**
 * The windows the desktop starts with (geometry.ts `opening`): the studio's Readme, the Terminal, then Projects in front, in one change
 * (silent, as the desktop's own start is). The Terminal leaves the focus to Projects, whose first folder takes it.
 */
export function openDesktop() {
  const { desk, openMany } = useWindows.getState();
  const at = opening(desk);
  openMany([
    { app: "readme", title: "Readme", size: { w: at.readme.w, h: at.readme.h }, at: at.readme, props: { type: at.readme.type } },
    { app: "terminal", title: "Terminal", size: { w: at.terminal.w, h: at.terminal.h }, at: at.terminal, props: { focusOnOpen: false } },
    { id: ids.folder("projects"), app: "folder", title: FOLDER_TITLES.projects, size: { w: at.projects.w, h: at.projects.h }, at: at.projects, props: { folder: "projects" } },
  ]);
}

/** Opens what an item or an icon stands for. `openProject` is the desktop's (it also moves the address). */
export function openTarget(target: Target, openProject: (slug: string) => void) {
  if (target.type === "folder") openFolder(target.id);
  else if (target.type === "project") openProject(target.slug);
  else if (target.app === "readme") openStudioReadme();
  else if (target.app === "terminal") openTerminal();
  else if (target.app === "lab") openLab();
  else if (target.app === "contact") openContact();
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
  trash: { type: "folder", id: "trash" },
};
