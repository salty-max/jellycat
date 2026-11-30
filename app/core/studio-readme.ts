// The studio Readme's rest: what follows its lead (app/core/studio.ts `README`), the experience, the skills and the languages, from the
// user's CV and the projects' repositories. It is written in the projects' README subset, without a title, so the shell, the desktop's
// Readme window and the phone's home page draw it as they draw a project's README. It is read with the page, not as a chunk of its own
// like a project's: the desktop opens the Readme at start, and the phone's home page prerenders it.

import source from "../content/studio.md?raw";
import sourceFr from "../content/studio.fr.md?raw";
import type { Locale } from "../i18n/locale";
import { parseReadme, type Block } from "./readme";

export const STUDIO_REST: readonly Block[] = parseReadme(source, "app/content/studio.md", { titled: false });

/** The rest in French, `app/content/studio.fr.md`: the same blocks, each saying what the English's says. */
const STUDIO_REST_FR: readonly Block[] = parseReadme(sourceFr, "app/content/studio.fr.md", { titled: false });

/** The Readme's rest in a language. */
export const studioRest = (locale: Locale): readonly Block[] => (locale === "fr" ? STUDIO_REST_FR : STUDIO_REST);
