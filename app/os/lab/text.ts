// The Lab's words (docs/i18n-plan.md, 2): its buttons and labels, the state line and the notes in the output (describe.ts words them from
// the run's data). What a program prints and gero's own diagnostics are gero's words, left in English
// (the window marks them `lang="en"`); so is the browser's message for a trap. The program names are gero's file names.

import { formatNumber } from "../../i18n/format";
import { texts, type Text } from "../../i18n/text";

const english = {
  reset: "Reset",
  run: "Run",
  stop: "Stop",
  /** The editor's label. */
  program: "Program",
  output: "Output",
  /** The state line. */
  loading: "loading gero.wasm",
  running: "running",
  halted: (steps: number) => `halted, ${formatNumber(steps, "en")} ${steps === 1 ? "step" : "steps"}`,
  stopped: (steps: number) => `stopped after ${formatNumber(steps, "en")} ${steps === 1 ? "step" : "steps"}`,
  faulted: (at: string) => `faulted at ${at}`,
  buildFailed: "build failed",
  trapped: "gero.wasm stopped",
  noModule: "could not load gero.wasm",
  noPrograms: "could not load the programs",
  /** The window, when its own code could not be fetched. */
  noLab: "could not load the Lab",
  /** The output's first line, when its start was dropped. */
  cut: (kilobytes: number) => `output cut to the last ${formatNumber(kilobytes, "en")} KB`,
  /** The output, for a build that failed with no diagnostics. */
  buildStatus: (status: number) => `the build failed: module status ${status}`,
  /** The output's last line when gero.wasm stopped: this, then why. */
  trapLead: "gero.wasm stopped:",
  imageRefused: (status: number) => `the image would not load: module status ${status}`,
  unknownReason: (reason: number) => `the module stopped the run for reason ${reason}`,
};

export const labText = texts(english, {
  reset: "Réinitialiser",
  run: "Exécuter",
  stop: "Arrêter",
  program: "Programme",
  output: "Sortie",
  loading: "chargement de gero.wasm",
  running: "en cours",
  // `pas`, the step of a debugger's `pas à pas`, is the same in the plural.
  halted: (steps) => `terminé, ${formatNumber(steps, "fr")} pas`,
  stopped: (steps) => `interrompu après ${formatNumber(steps, "fr")} pas`,
  faulted: (at) => `erreur à l'adresse ${at}`,
  buildFailed: "échec de la compilation",
  trapped: "gero.wasm s'est arrêté",
  noModule: "impossible de charger gero.wasm",
  noPrograms: "impossible de charger les programmes",
  noLab: "impossible de charger le Labo",
  cut: (kilobytes) => `sortie coupée aux ${formatNumber(kilobytes, "fr")} derniers Ko`,
  buildStatus: (status) => `échec de la compilation\u00a0: statut du module ${status}`,
  trapLead: "gero.wasm s'est arrêté\u00a0:",
  imageRefused: (status) => `l'image ne s'est pas chargée\u00a0: statut du module ${status}`,
  unknownReason: (reason) => `le module a arrêté l'exécution pour la raison ${reason}`,
});

export type LabWords = Text<typeof english>;
