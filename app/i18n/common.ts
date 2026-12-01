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

/** `de Hundo`, `d'addon-kit`: French drops the vowel of `de` before a name that starts with one. */
const of = (name: string) => (/^[aeiouàâäéèêëîïôöùûü]/i.test(name) ? `d'${name}` : `de ${name}`);

export const commonText = texts(
  {
    /**
     * The desktop's icons and Jelly HD's items, the windows they open, the phone's sections and the boot's lines: Projects is also the
     * phone's row of a project's neighbours, as a screen reader names it.
     */
    projects: "Projects",
    readme: "Readme",
    lab: "Lab",
    contact: "Contact",
    sectors: "Sectors",
    /** Bitmap, the paint app: its name in both languages, as French developers say it. */
    bitmap: "Bitmap",
    /** A folder's count, on the desktop and on the phone: `4 items`, or `1 item`. */
    items: (count: number) => `${count} item${count === 1 ? "" : "s"}`,
    /** A window's close box, the phone's viewer and sheet. */
    close: "Close",
    /** The credits' heading, in About on the desktop and in the phone's About sheet: what the visitor's browser runs comes under it. */
    builtWith: "Built with",
    /** A project's README whose chunk didn't arrive: the desktop's Readme window, the phone's project page, the shell's `cat`. */
    readmeFailed: "README: could not be loaded",
    /** A project's windows, by its name, as the title bars, the Terminal's lines and the phone's viewer name them. */
    infoTitle: (name: string) => `${name} Info`,
    readmeTitle: (name: string) => `${name} Readme`,
    screenshotsTitle: (name: string) => `${name} Screenshots`,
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
    projects: "Projets",
    readme: "Lisez-moi",
    lab: "Labo",
    contact: "Contact",
    sectors: "Secteurs",
    bitmap: "Bitmap",
    // French counts 0 and 1 as singular.
    items: (count) => `${count} élément${count > 1 ? "s" : ""}`,
    close: "Fermer",
    builtWith: "Construit avec",
    readmeFailed: "README\u00a0: chargement impossible",
    infoTitle: (name) => `Infos ${of(name)}`,
    readmeTitle: (name) => `Lisez-moi ${of(name)}`,
    screenshotsTitle: (name) => `Captures d'écran ${of(name)}`,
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
