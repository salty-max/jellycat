// The phone's words (docs/i18n-plan.md, 2): the home page, a project's page, the viewer and the Control Panel's sheet. The French
// follows the plan's glossary; the user reads it all before the release. The contact form's words are app/os/contact/text.ts's, the
// settings' app/os/controls/text.ts's, the ones several surfaces say app/i18n/common.ts's.

import { plainText, studioReadme } from "../../core/studio";
import type { Locale } from "../../i18n/locale";
import { texts } from "../../i18n/text";

/** `de Hundo`, `d'addon-kit`: French drops the vowel of `de` before a name that starts with one. */
const of = (name: string) => (/^[aeiouàâäéèêëîïôöùûü]/i.test(name) ? `d'${name}` : `de ${name}`);

export const phoneText = texts(
  {
    /** The home page's tabs, as a screen reader names them. */
    onThisPage: "On this page",
    /** The studio's Readme: its tab and its title bar on the home page. */
    readme: "Readme",
    /** A folder's title bar: `11 items`, or `1 item`. */
    items: (count: number) => `${count} item${count === 1 ? "" : "s"}`,
    /** The Lab's section, and its one card's line (the line gero-lab's README opens on). */
    lab: "Lab",
    labCard: "Browser playground for the Gero VM.",
    /** A project's page: its neighbours (projects), their row as a screen reader names it, and a README that could not be loaded. */
    previous: "Previous",
    next: "Next",
    projects: "Projects",
    readmeFailed: "README: could not be loaded",
    /** The viewer: its name, and its buttons (pictures). */
    screenshotsOf: (name: string) => `${name} screenshots`,
    previousPicture: "Previous",
    nextPicture: "Next",
    /** The viewer's button and the sheet's close box. */
    close: "Close",
  },
  {
    onThisPage: "Sur cette page",
    readme: "Lisez-moi",
    // French counts 0 and 1 as singular.
    items: (count) => `${count} élément${count > 1 ? "s" : ""}`,
    lab: "Labo",
    labCard: "Bac à sable dans le navigateur pour la VM Gero.",
    // A project: masculine.
    previous: "Précédent",
    next: "Suivant",
    projects: "Projets",
    readmeFailed: "README\u00a0: chargement impossible",
    screenshotsOf: (name) => `Captures d'écran ${of(name)}`,
    // A picture (une image): feminine.
    previousPicture: "Précédente",
    nextPicture: "Suivante",
    close: "Fermer",
  },
);

/**
 * The studio Readme's lead without its name and its contact line, as one paragraph: who runs the studio and what they make. The phone's
 * home page has the contact as rows of its own.
 */
export const studioLead = (locale: Locale) =>
  plainText(
    studioReadme(locale)
      .slice(1, -1)
      .filter((line) => line.length > 0),
  ).replaceAll("\n", " ");
