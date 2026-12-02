// Sectors' words (docs/i18n-plan.md, 2): the info line, the buttons, the status a screen reader hears after each move, and the plain
// messages when the game could not load or stopped. The screen holds no words of its own: the program draws sectors, never text.
// The window's name is common.ts's `sectors`. The French follows the glossary; the user reads it before the release.

import { texts, type Text } from "../../i18n/text";

const english = {
  /** The info line: the disk open of those there are, and how many of its free sectors are written. `-` until the program has run. */
  disk: (n: number, of: number) => `Disk ${n} of ${of}`,
  written: (written: number, total: number) => `${written} of ${total} written`,
  /** The picker's button and its items. */
  pick: (n: number) => `Disk ${n}`,
  undo: "Undo",
  startOver: "Start over",
  /** The screen, as a screen reader meets it (the characters on it are hidden: the status says what they show). */
  screen: "Screen",
  /** The status after a move: where the head stands (from 1) and where it can go. */
  at: (row: number, col: number) => `Row ${row}, column ${col}.`,
  /** `Free: right, down.` (the directions worded and joined by the window), or none. */
  free: (directions: string) => `Free: ${directions}.`,
  freeNone: "Free: none.",
  up: "up",
  down: "down",
  left: "left",
  right: "right",
  diskWritten: "Disk written.",
  /** The game could not be loaded, or stopped. Plain, as the Lab's. */
  noGame: "could not load the game",
  buildFailed: "build failed",
  faulted: (at: string) => `faulted at ${at}`,
  halted: "the program ended",
  capped: "the program did not answer",
  trapped: "gero.wasm stopped",
};

export const gameText = texts(english, {
  disk: (n, of) => `Disque ${n} sur ${of}`,
  written: (written, total) => `${written} écrit${written > 1 ? "s" : ""} sur ${total}`,
  pick: (n) => `Disque ${n}`,
  undo: "Annuler",
  startOver: "Recommencer",
  screen: "Écran",
  at: (row, col) => `Ligne ${row}, colonne ${col}.`,
  free: (directions) => `Libres\u00a0: ${directions}.`,
  freeNone: "Libres\u00a0: aucune.",
  up: "haut",
  down: "bas",
  left: "gauche",
  right: "droite",
  diskWritten: "Disque écrit.",
  noGame: "impossible de charger le jeu",
  buildFailed: "échec de la compilation",
  faulted: (at) => `erreur à l'adresse ${at}`,
  halted: "le programme s'est terminé",
  capped: "le programme ne répond plus",
  trapped: "gero.wasm s'est arrêté",
});

export type GameWords = Text<typeof english>;
