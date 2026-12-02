import { namesAt, type FsDir } from "../../../core/fs";
import { FOLDERS, type Folder } from "../../../core/projects";
import { commonText, folderName, kindName } from "../../../i18n/common";
import { compareNames } from "../../../i18n/format";
import type { Locale } from "../../../i18n/locale";
import type { PixelIconName } from "../../icons/names";
import { desktopText } from "../text";

/** The folders a window can show: the disk, its Projects folder, each project folder, and the Trash. */
export type FolderId = "hd" | "projects" | "trash" | Folder;

/** A folder's title in a language: its window's, and its listbox's name. Jelly HD is the disk's name in both. */
export function folderTitle(id: FolderId, locale: Locale): string {
  if (id === "hd") return "Jelly HD";
  if (id === "projects") return commonText[locale].projects;
  if (id === "trash") return desktopText[locale].trash;
  return folderName(id, locale);
}

/** What opening an item does. */
export type Target = { type: "folder"; id: FolderId } | { type: "app"; app: "readme" | "terminal" | "lab" | "panel" | "contact" | "legal" | "sectors" | "bitmap" } | { type: "project"; slug: string };

/** An item of a folder, named in the page's language. */
export type FolderItem = { key: string; name: string; icon: PixelIconName; kind: string; target: Target };

/** Jelly HD's items, in the order the mockup lists them. */
function hd(locale: Locale): readonly FolderItem[] {
  const t = desktopText[locale];
  const common = commonText[locale];
  return [
    { key: "projects", name: common.projects, icon: "folder", kind: t.folder, target: { type: "folder", id: "projects" } },
    { key: "readme", name: common.readme, icon: "doc", kind: t.text, target: { type: "app", app: "readme" } },
    { key: "legal", name: common.legalTitle, icon: "doc", kind: t.text, target: { type: "app", app: "legal" } },
    { key: "terminal", name: t.terminal, icon: "term", kind: t.application, target: { type: "app", app: "terminal" } },
    { key: "lab", name: common.lab, icon: "lab", kind: t.application, target: { type: "app", app: "lab" } },
    { key: "contact", name: common.contact, icon: "mail", kind: t.application, target: { type: "app", app: "contact" } },
    { key: "sectors", name: common.sectors, icon: "sectors", kind: t.application, target: { type: "app", app: "sectors" } },
    { key: "bitmap", name: common.bitmap, icon: "bitmap", kind: t.application, target: { type: "app", app: "bitmap" } },
    { key: "panel", name: common.controlPanel, icon: "panel", kind: t.application, target: { type: "app", app: "panel" } },
  ];
}

const isDir = (node: unknown): node is FsDir => (node as FsDir).kind === "dir";

/**
 * What a folder holds, in the order the data lists it (the window's icon view), named in a language. Projects and its folders read the
 * file system (`~/projects`).
 */
export function folderItems(id: FolderId, locale: Locale): readonly FolderItem[] {
  if (id === "hd") return hd(locale);
  if (id === "trash") return [];
  const dir = namesAt(id === "projects" ? ["projects"] : ["projects", id]);
  if (!dir || !isDir(dir)) return [];
  if (id === "projects") {
    return FOLDERS.flatMap((folder) =>
      dir.children.some((child) => child.name === folder)
        ? [{ key: folder, name: folderName(folder, locale), icon: "folder" as const, kind: desktopText[locale].folder, target: { type: "folder" as const, id: folder } }]
        : [],
    );
  }
  return dir.children.flatMap((node) =>
    isDir(node) && node.project
      ? [{ key: node.project.slug, name: node.project.name, icon: "app" as const, kind: kindName(node.project.kind, locale), target: { type: "project" as const, slug: node.project.slug } }]
      : [],
  );
}

/** The list view's order: by name, in the language's order. */
export const byName = (items: readonly FolderItem[], locale: Locale) => [...items].sort((a, b) => compareNames(locale)(a.name, b.name));
