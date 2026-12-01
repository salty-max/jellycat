// The phone's words (docs/i18n-plan.md, 2): the home page, a project's page, the viewer and the Control Panel's sheet. The French
// follows the plan's glossary; the user reads it all before the release. The contact form's words are app/os/contact/text.ts's, the
// settings' app/os/controls/text.ts's, the ones several surfaces say app/i18n/common.ts's.

import { plainText, studioReadme } from "../../core/studio";
import type { Locale } from "../../i18n/locale";
import { texts } from "../../i18n/text";

export const phoneText = texts(
  {
    /** The home page's tabs, as a screen reader names them. */
    onThisPage: "On this page",
    /** The Lab's one card's line (the line gero-lab's README opens on). */
    labCard: "Browser playground for the Gero VM.",
    /** A project's page: its neighbours (projects). */
    previous: "Previous",
    next: "Next",
    /** The viewer's buttons (pictures). */
    previousPicture: "Previous",
    nextPicture: "Next",
    /** The About sheet's rows for the build (the footer's `Jelly-OS 1.0`): the same words in both languages. */
    commit: "Commit",
    date: "Date",
  },
  {
    onThisPage: "Sur cette page",
    labCard: "Bac à sable dans le navigateur pour la VM Gero.",
    // A project: masculine.
    previous: "Précédent",
    next: "Suivant",
    // A picture (une image): feminine.
    previousPicture: "Précédente",
    nextPicture: "Suivante",
    commit: "Commit",
    date: "Date",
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
