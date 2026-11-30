// The boot's words (docs/i18n-plan.md, 2): the log's labels and values, its last line, and the boot screen's and the shut-down screen's
// words. The log is `aria-hidden`, but it is the page's language too. Its labels are padded to 12 characters: each fits in 11.
// The boot screen (app/os/boot-screen.tsx, in the page's own chunk) reads this file too: it holds only words.

import { texts } from "../../i18n/text";

export const bootText = texts(
  {
    memory: "Memory",
    processors: "Processors",
    screen: "Screen",
    clock: "Clock",
    projects: "Projects",
    lab: "Lab",
    /** The machine's floors: `at least 8 GB`, `at least 512 MB`, `at least 10` (processors). */
    atLeastGb: (count: string) => `at least ${count} GB`,
    atLeastMb: (count: string) => `at least ${count} MB`,
    atLeast: (count: string) => `at least ${count}`,
    /** Jelly HD's count as it is walked: `files 22, directories 25`. */
    walk: (files: string, directories: string) => `files ${files}, directories ${directories}`,
    /** `19: web 4, addons 11, engines 1, tools 3`, the folders' names given. */
    projectsLine: (total: string, folders: string) => `${total}: ${folders}`,
    /** The log's last line, and the boot screen's hidden one. */
    startingUp: "Starting up",
    /** The shut-down screen. */
    shutDown: (os: string) => `${os} has shut down.`,
    clickToRestart: "Click to restart.",
  },
  {
    memory: "Mémoire",
    processors: "Processeurs",
    screen: "Écran",
    clock: "Horloge",
    projects: "Projets",
    lab: "Labo",
    atLeastGb: (count) => `au moins ${count} Go`,
    atLeastMb: (count) => `au moins ${count} Mo`,
    atLeast: (count) => `au moins ${count}`,
    walk: (files, directories) => `fichiers ${files}, dossiers ${directories}`,
    projectsLine: (total, folders) => `${total}\u00a0: ${folders}`,
    startingUp: "Démarrage",
    shutDown: (os) => `${os} s'est éteint.`,
    clickToRestart: "Cliquez pour redémarrer.",
  },
);
