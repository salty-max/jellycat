import { plainText, README } from "../../core/studio";

/** `3 pictures`, or `1 picture`. */
export const pictureCount = (count: number) => `${count} picture${count === 1 ? "" : "s"}`;

/** `11 items`, or `1 item`: the folder window's info line. */
export const itemCount = (count: number) => `${count} item${count === 1 ? "" : "s"}`;

/**
 * The studio Readme's lead without its name and its contact line, as one paragraph: who runs the studio and what they make. The phone's
 * home page has the contact as rows of its own.
 */
export const STUDIO_LEAD = plainText(README.slice(1, -1).filter((line) => line.length > 0)).replaceAll("\n", " ");
