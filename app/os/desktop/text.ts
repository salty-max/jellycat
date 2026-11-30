// The desktop's words (docs/i18n-plan.md, 2): the menu bar, the icons, the folders, Info, the windows and the alerts. The French follows
// the plan's glossary; the user reads it all before the release. The settings' words are app/os/controls/text.ts's, the ones several
// surfaces say app/i18n/common.ts's.

import { texts } from "../../i18n/text";

/** `de Hundo`, `d'addon-kit`: French drops the vowel of `de` before a name that starts with one. */
const of = (name: string) => (/^[aeiouàâäéèêëîïôöùûü]/i.test(name) ? `d'${name}` : `de ${name}`);

export const desktopText = texts(
  {
    /** The menu bar's menus. */
    file: "File",
    edit: "Edit",
    view: "View",
    special: "Special",
    window: "Window",
    /** The cat menu's first item, and the dialog it opens. */
    about: (os: string) => `About ${os}`,
    open: "Open",
    getInfo: "Get Info",
    closeWindow: "Close Window",
    undo: "Undo",
    cut: "Cut",
    copy: "Copy",
    paste: "Paste",
    /** The View menu's two views. */
    byIcon: "by Icon",
    byName: "by Name",
    greenPhosphor: "Green phosphor",
    amberPhosphor: "Amber phosphor",
    whitePhosphor: "White phosphor",
    crtEffects: "CRT effects",
    /** The Special menu's check item and the Control Panel's Desktop row. */
    ditherPattern: "Dither pattern",
    restart: "Restart",
    shutDown: "Shut Down...",
    /** The Window menu with no window open. */
    noWindows: "No windows",
    /** Shut Down...'s question and its button. */
    shutDownQuestion: (os: string) => `Shut down ${os}?`,
    shutDownButton: "Shut Down",
    cancel: "Cancel",
    ok: "OK",
    /** The icons' listbox, and the Control Panel's row for the desktop's own setting. */
    desktop: "Desktop",
    /** The desktop's icons, Jelly HD's items and the windows they open. */
    projects: "Projects",
    readme: "Readme",
    terminal: "Terminal",
    lab: "Lab",
    contact: "Contact",
    trash: "Trash",
    /** A folder's info line: `4 items`, `by icon`. */
    items: (count: number) => `${count} item${count === 1 ? "" : "s"}`,
    iconView: "by icon",
    nameView: "by name",
    noItems: "No items",
    /** The list view's columns, and the kinds of Jelly HD's items. */
    name: "Name",
    kind: "Kind",
    folder: "Folder",
    text: "Text",
    application: "Application",
    /** Info's button to the viewer, and its default button. */
    viewPictures: "View",
    openReadme: "Open Readme",
    /** A project's windows, by its name. */
    infoTitle: (name: string) => `${name} Info`,
    readmeTitle: (name: string) => `${name} Readme`,
    screenshotsTitle: (name: string) => `${name} Screenshots`,
    /** A window's boxes, and its title bar as a screen reader names it. */
    collapse: "Collapse",
    zoom: "Zoom",
    close: "Close",
    titleBar: (title: string) => `${title}: arrows move, Shift and arrows resize`,
    /** A project's Readme window whose README could not be fetched. */
    readmeFailed: "README: could not be loaded",
  },
  {
    file: "Fichier",
    edit: "Édition",
    view: "Affichage",
    special: "Spécial",
    window: "Fenêtre",
    about: (os) => `À propos de ${os}`,
    open: "Ouvrir",
    getInfo: "Lire les infos",
    closeWindow: "Fermer la fenêtre",
    undo: "Annuler",
    cut: "Couper",
    copy: "Copier",
    paste: "Coller",
    byIcon: "par icône",
    byName: "par nom",
    greenPhosphor: "Phosphore vert",
    amberPhosphor: "Phosphore ambre",
    whitePhosphor: "Phosphore blanc",
    crtEffects: "Effets du tube",
    ditherPattern: "Motif tramé",
    restart: "Redémarrer",
    shutDown: "Éteindre...",
    noWindows: "Aucune fenêtre",
    shutDownQuestion: (os) => `Éteindre ${os}\u00a0?`,
    shutDownButton: "Éteindre",
    cancel: "Annuler",
    ok: "OK",
    desktop: "Bureau",
    projects: "Projets",
    readme: "Lisez-moi",
    terminal: "Terminal",
    lab: "Labo",
    contact: "Contact",
    trash: "Corbeille",
    // French counts 0 and 1 as singular.
    items: (count) => `${count} élément${count > 1 ? "s" : ""}`,
    iconView: "par icône",
    nameView: "par nom",
    noItems: "Aucun élément",
    name: "Nom",
    kind: "Type",
    folder: "Dossier",
    text: "Texte",
    application: "Application",
    viewPictures: "Voir",
    openReadme: "Ouvrir le Lisez-moi",
    infoTitle: (name) => `Infos ${of(name)}`,
    readmeTitle: (name) => `Lisez-moi ${of(name)}`,
    screenshotsTitle: (name) => `Captures d'écran ${of(name)}`,
    collapse: "Réduire",
    zoom: "Agrandir",
    close: "Fermer",
    titleBar: (title) => `${title}\u00a0: les flèches déplacent, Maj et les flèches redimensionnent`,
    readmeFailed: "README\u00a0: chargement impossible",
  },
);
