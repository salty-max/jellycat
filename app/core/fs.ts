// The shell's file system, built from the data: `~/README`, `~/contact.txt`, `~/legal-notice.txt` and
// `~/projects/<folder>/<slug>/README`, a directory per project holding its README (there is no `<slug>.txt`: the card comes from
// `open`). A path is a list of names from the home directory, `[]` being `~`. Resolution and sorting are ported from the shell mockup.

import type { Locale } from "../i18n/locale";
import { legalFile } from "./legal";
import { FOLDERS, PROJECTS, type Project } from "./projects";
import { readmeText, type Block } from "./readme";
import { contactFile, plainText, studioReadme, type TextFile } from "./studio";
import { studioRest } from "./studio-readme";

export type FsDir = {
  kind: "dir";
  name: string;
  children: readonly FsNode[];
  /** Set on a project's own directory, which `open` shows as a card. */
  project?: Project;
};

/**
 * A text file of the studio's: `README`, `contact.txt` and `legal-notice.txt` in the home directory. The Readme has a `rest` after
 * its lines, in the README subset (app/core/studio-readme.ts): it is the studio's Readme, which `less` pages and the desktop opens in
 * its window.
 */
export type FsText = { kind: "file"; name: string; content: TextFile; rest?: readonly Block[] };

/** A project's README: its text is `app/core/readme.ts`'s, loaded by slug, so the tree holds only the project. */
export type FsReadme = { kind: "readme"; name: "README"; project: Project };

export type FsNode = FsDir | FsText | FsReadme;

const dir = (name: string, children: readonly FsNode[], project?: Project): FsDir => ({ kind: "dir", name, children, project });

/** Dirs first, then by name, as `ls` lists them: the names are the same in both languages, so is their order. */
export function sortedChildren(parent: FsDir): FsNode[] {
  return [...parent.children].sort((a, b) => Number(b.kind === "dir") - Number(a.kind === "dir") || a.name.localeCompare(b.name, "en"));
}

/** `~` in a language: the same names in each, the studio's files (`README`, `contact.txt`, `legal-notice.txt`) in that language. */
const home = (locale: Locale): FsDir =>
  dir("~", [
    { kind: "file", name: "README", content: studioReadme(locale), rest: studioRest(locale) },
    { kind: "file", name: "contact.txt", content: contactFile(locale) },
    { kind: "file", name: "legal-notice.txt", content: legalFile(locale) },
    dir(
      "projects",
      FOLDERS.map((folder) =>
        dir(
          folder,
          PROJECTS.filter((project) => project.folder === folder).map((project) =>
            dir(project.slug, [{ kind: "readme", name: "README", project }], project),
          ),
        ),
      ),
    ),
  ]);

const HOMES: Readonly<Record<Locale, FsDir>> = { en: home("en"), fr: home("fr") };

/** `~`: the home directory the session starts in, in English (its names are the same in every language). */
export const HOME: FsDir = HOMES.en;

/** The path as the names from `~`, `.` and `..` resolved; `~` and a leading `/` start at home (the OS has no other root). */
export function resolve(cwd: readonly string[], input: string): string[] {
  const parts = /^[~/]/.test(input) ? [] : [...cwd];
  for (const name of input.replace(/^~\/?|^\//, "").split("/")) {
    if (!name || name === ".") continue;
    if (name === "..") parts.pop();
    else parts.push(name);
  }
  return parts;
}

/** The node at the path, or `null`; a file's content is in the language. */
export function nodeAt(path: readonly string[], locale: Locale): FsNode | null {
  let node: FsNode = HOMES[locale];
  for (const name of path) {
    if (node.kind !== "dir") return null;
    const next: FsNode | undefined = node.children.find((child) => child.name === name);
    if (!next) return null;
    node = next;
  }
  return node;
}

/**
 * The node at the path for its names alone (a listing, a completion), or `null`: the names are the same in every language's tree
 * (docs/i18n-plan.md, "One language per page"), so any one serves. Whatever reads a file's content asks `nodeAt` with the language.
 */
export const namesAt = (path: readonly string[]): FsNode | null => nodeAt(path, "en");

/** `~`, `~/projects/web`: the path as the prompt and the status bar show it. */
export const homePath = (path: readonly string[]) => "~" + (path.length ? "/" + path.join("/") : "");

/** `/home/guest/projects`: the path as `pwd` prints it. */
export const absolutePath = (path: readonly string[]) => "/home/guest" + (path.length ? "/" + path.join("/") : "");

/** A project's README path (`~/projects/<folder>/<slug>/README`): projects.ts's, so a page can name it without the tree. */
export { readmePath } from "./projects";

/** A text file as plain text, each link as its words, and its rest after a blank line. */
export const fileText = (file: FsText) => plainText(file.content) + (file.rest ? "\n\n" + readmeText(file.rest) : "");

/** The project whose slug or name starts with the words, as `open` and `view` take them: the first in the project data. */
export function findProject(query: string): Project | undefined {
  const q = query.toLowerCase();
  return PROJECTS.find((project) => project.slug.startsWith(q) || project.name.toLowerCase().startsWith(q));
}
