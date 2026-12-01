// The desktop's words (docs/i18n-plan.md, 2): the menu bar, the icons, the folders, Info, the windows and the alerts. The French follows
// the plan's glossary; the user reads it all before the release. The settings' words are app/os/controls/text.ts's, the ones several
// surfaces say app/i18n/common.ts's.

import { texts } from "../../i18n/text";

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
    /** Edit's two items, in a window with text to copy. */
    copy: "Copy",
    selectAll: "Select All",
    /** The View menu's two views, in a folder window. */
    byIcon: "by Icon",
    byName: "by Name",
    /** The View menu on the desktop: the icons back on their default layout. */
    cleanUp: "Clean Up",
    greenPhosphor: "Green phosphor",
    amberPhosphor: "Amber phosphor",
    whitePhosphor: "White phosphor",
    crtEffects: "CRT effects",
    /** The Special menu's check item and the Control Panel's Desktop row. */
    ditherPattern: "Dither pattern",
    restart: "Restart",
    shutDown: "Shut Down...",
    /** Shut Down...'s question and its button. */
    shutDownQuestion: (os: string) => `Shut down ${os}?`,
    shutDownButton: "Shut Down",
    cancel: "Cancel",
    ok: "OK",
    /** About's cat, a button (unmarked: a hidden thing) that shows the credits under the OS and the studio. */
    credits: "Credits",
    /** The icons' listbox, and the Control Panel's row for the desktop's own setting. */
    desktop: "Desktop",
    /** The desktop's icons, Jelly HD's items and the windows they open, besides the ones common.ts names (Projects, Readme, Lab, Contact). */
    terminal: "Terminal",
    trash: "Trash",
    /** A folder's view, in its info line after its count (common.ts `items`): `by icon`. */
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
    /** A window's boxes (its close box is common.ts's), and its title bar as a screen reader names it. */
    collapse: "Collapse",
    zoom: "Zoom",
    titleBar: (title: string) => `${title}: arrows move, Shift and arrows resize`,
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
    copy: "Copier",
    selectAll: "Tout sélectionner",
    byIcon: "par icône",
    byName: "par nom",
    cleanUp: "Ranger",
    greenPhosphor: "Phosphore vert",
    amberPhosphor: "Phosphore ambre",
    whitePhosphor: "Phosphore blanc",
    crtEffects: "Effets du tube",
    ditherPattern: "Motif tramé",
    restart: "Redémarrer",
    shutDown: "Éteindre...",
    shutDownQuestion: (os) => `Éteindre ${os}\u00a0?`,
    shutDownButton: "Éteindre",
    cancel: "Annuler",
    ok: "OK",
    credits: "Crédits",
    desktop: "Bureau",
    terminal: "Terminal",
    trash: "Corbeille",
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
    collapse: "Réduire",
    zoom: "Agrandir",
    titleBar: (title) => `${title}\u00a0: les flèches déplacent, Maj et les flèches redimensionnent`,
  },
);
