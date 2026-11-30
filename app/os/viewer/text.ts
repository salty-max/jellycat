// The screenshot viewer's words (docs/i18n-plan.md, 2). The pictures' alts are the projects' (`projectIn`).

import { texts } from "../../i18n/text";

export const viewerText = texts(
  {
    /** The count in the info line: `2 of 3`. */
    count: (at: number, of: number) => `${at} of ${of}`,
    previous: "Previous picture",
    next: "Next picture",
  },
  {
    count: (at, of) => `${at} sur ${of}`,
    previous: "Image précédente",
    next: "Image suivante",
  },
);
