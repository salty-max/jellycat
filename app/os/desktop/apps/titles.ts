import { projectBySlug } from "../../../core/projects";
import { commonText } from "../../../i18n/common";
import { useLocale, type Locale } from "../../../i18n/locale";
import { desktopText } from "../text";
import type { WindowState } from "../windows/store";
import { folderTitle, type FolderId } from "./folder-model";

/** What names a window: its app and what it was opened with (its folder, its project), and a title of its own for any other app. */
type Named = Pick<WindowState, "app" | "props" | "title">;

/**
 * A window's title in a language, derived from what it holds rather than stored when it opened, so an open window takes the page's
 * language the moment the switch is used: `Hundo Info`, `Infos de Hundo`.
 */
export function windowTitle({ app, props, title }: Named, locale: Locale): string {
  const t = commonText[locale];
  const project = typeof props.slug === "string" ? projectBySlug(props.slug) : undefined;
  switch (app) {
    case "folder":
      return folderTitle(props.folder as FolderId, locale);
    case "info":
      if (project) return t.infoTitle(project.name);
      break;
    case "project-readme":
      if (project) return t.readmeTitle(project.name);
      break;
    case "viewer":
      if (project) return t.screenshotsTitle(project.name);
      break;
    case "readme":
      return t.readme;
    case "terminal":
      return desktopText[locale].terminal;
    case "lab":
      return t.lab;
    case "contact":
      return t.contact;
    case "sectors":
      return t.sectors;
    case "bitmap":
      return t.bitmap;
    case "panel":
      return t.controlPanel;
    case "legal":
      return t.legalTitle;
  }
  return title ?? app;
}

/** The window's title in the page's language. */
export const useWindowTitle = (window: Named) => windowTitle(window, useLocale());
