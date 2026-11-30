// The words several surfaces say (docs/i18n-plan.md, 2): written once here, so the surfaces' own words (each a `text.ts` beside its
// code) never share a file. The French follows the plan's glossary; the user reads it all before the release.

import type { Folder } from "../core/projects";
import { texts } from "./text";
import type { Locale } from "./locale";

/** A project's kind, as projects.ts writes it (in English). */
export const KINDS = ["Web app", "WoW addon", "Desktop app", "Virtual machine", "Lua kit", "Game data", "Dev tool"] as const;
export type Kind = (typeof KINDS)[number];

const KIND_FR: Record<Kind, string> = {
  "Web app": "Application web",
  "WoW addon": "Addon WoW",
  "Desktop app": "Application de bureau",
  "Virtual machine": "Machine virtuelle",
  "Lua kit": "Kit Lua",
  "Game data": "Données de jeu",
  "Dev tool": "Outil de développement",
};

/** A project's kind in a language. */
export const kindName = (kind: Kind, locale: Locale): string => (locale === "fr" ? KIND_FR[kind] : kind);

const FOLDER_NAMES: Record<Locale, Record<Folder, string>> = {
  en: { web: "Web", addons: "Addons", engines: "Engines", tools: "Tools" },
  // "Addons" is the word French players use; "extension" is an expansion of the game in French WoW.
  fr: { web: "Web", addons: "Addons", engines: "Moteurs", tools: "Outils" },
};

/** A folder's name as the desktop, the phone and the preview images show it (its directory in the shell keeps its English name). */
export const folderName = (folder: Folder, locale: Locale): string => FOLDER_NAMES[locale][folder];

/** Each language's name, in that language: the switch shows them as they are, whatever the page's language. */
export const LANGUAGE_NAMES: Readonly<Record<Locale, string>> = { en: "English", fr: "Français" };

export const commonText = texts(
  {
    /** A project's facts, as Info, the shell's card and the phone's page label them. */
    stack: "Stack",
    link: "Link",
    source: "Source",
    screenshots: "Screenshots",
    /** `3 pictures`, or `1 picture`. */
    pictures: (count: number) => `${count} picture${count === 1 ? "" : "s"}`,
    controlPanel: "Control Panel",
    /** The mentions légales' name, everywhere it shows. */
    legalTitle: "Legal notice",
    /** The switch's own label. */
    language: "Language",
    /** The menu bar's language menu, read by a screen reader: its visible code is in it, as a word (axe drops what is in parentheses). */
    languageMenu: (code: string) => `Language: ${code}`,
  },
  {
    stack: "Technologies",
    link: "Lien",
    source: "Source",
    screenshots: "Captures",
    pictures: (count) => `${count} image${count > 1 ? "s" : ""}`,
    controlPanel: "Panneau de configuration",
    legalTitle: "Mentions légales",
    language: "Langue",
    languageMenu: (code) => `Langue\u00a0: ${code}`,
  },
);
