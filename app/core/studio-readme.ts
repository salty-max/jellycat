// The studio Readme's rest: what follows its lead (app/core/studio.ts `README`), the experience, the skills and the languages, from the
// user's CV and the projects' repositories. It is written in the projects' README subset, without a title, so the shell, the desktop's
// Readme window and the phone's home page draw it as they draw a project's README. It is read with the page, not as a chunk of its own
// like a project's: the desktop opens the Readme at start, and the phone's home page prerenders it.

import source from "../content/studio.md?raw";
import { parseReadme, type Block } from "./readme";

export const STUDIO_REST: readonly Block[] = parseReadme(source, "app/content/studio.md", { titled: false });
