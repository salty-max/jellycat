// The shell's own words around its output (docs/i18n-plan.md, 2): the input's and the log's names, the full-screen views' key bars and
// panes, what the host's Lab says, and the Terminal's lines when it opens a window. What the commands print is app/core/shell-text.ts's.
// Key caps name keys as the keyboard does in the language (`Entrée`); the keys themselves stay the same.

import { texts } from "../../i18n/text";

export const shellUiText = texts(
  {
    input: "Terminal input",
    output: "Terminal output",
    /** The key bars' caps and what each does. */
    capEnter: "Enter",
    capSpace: "Space b",
    capBackspace: "Bksp",
    move: "move",
    open: "open",
    up: "up",
    quit: "quit",
    scroll: "scroll",
    page: "page",
    /** Where the pager stands, in its top border: `top`, `42%`, `end`. */
    top: "top",
    end: "end",
    percent: (value: number) => `${value}%`,
    /** `browse`'s panes: the list, the selection, and what the right pane says of `..` and of an empty directory. */
    directory: "Directory",
    selection: "Selection",
    parent: "Parent directory",
    empty: "Empty",
    /** What stands where the host's `browse` goes until it plugs one in. */
    placeholder: "browse is a placeholder until the host plugs it in.",
    /** `gero` in a shell with no Lab, or when the programs don't load, or for a name the Lab hasn't. */
    noLab: "gero: the Lab is not available here",
    noPrograms: "gero: could not load the programs",
    noProgram: (name: string) => `gero: no program named ${name}`,
    /** `sectors` and `bitmap` (unlisted) in a shell with no window to open (Storybook, the tests). */
    noSectors: "sectors: the game is not available here",
    noBitmap: "bitmap: Bitmap is not available here",
    /** The Terminal's line when it opens a window, the window named as its title bar names it (`opened Hundo Readme`). */
    openedReadme: (window: string) => `opened ${window}`,
    openedScreenshots: (window: string) => `opened ${window}`,
    openedLab: (window: string) => `opened ${window}`,
    openedSectors: (window: string) => `opened ${window}`,
    openedBitmap: (window: string) => `opened ${window}`,
  },
  {
    input: "Saisie du terminal",
    output: "Sortie du terminal",
    capEnter: "Entrée",
    capSpace: "Espace b",
    // Backspace as a French PC keyboard abbreviates it: "Retour" alone is Enter on a French Mac.
    capBackspace: "Ret. arr.",
    move: "déplacer",
    open: "ouvrir",
    up: "remonter",
    quit: "quitter",
    scroll: "défiler",
    page: "par page",
    top: "début",
    end: "fin",
    percent: (value) => `${value}\u00a0%`,
    directory: "Dossier",
    selection: "Sélection",
    parent: "Dossier parent",
    empty: "Vide",
    placeholder: "browse est un emplacement réservé, en attente de l'hôte.",
    noLab: "gero: le Labo n'est pas disponible ici",
    noPrograms: "gero: impossible de charger les programmes",
    noProgram: (name) => `gero: aucun programme nommé ${name}`,
    noSectors: "sectors: le jeu n'est pas disponible ici",
    noBitmap: "bitmap: Bitmap n'est pas disponible ici",
    // The French agrees with the window: le Lisez-moi, le Labo (ouvert), les Captures d'écran (ouvertes).
    openedReadme: (window) => `${window} ouvert`,
    openedScreenshots: (window) => `${window} ouvertes`,
    openedLab: (window) => `${window} ouvert`,
    // A program's name takes the masculine singular: Secteurs (ouvert), Bitmap (ouvert).
    openedSectors: (window) => `${window} ouvert`,
    openedBitmap: (window) => `${window} ouvert`,
  },
);
