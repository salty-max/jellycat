// The studio's own files: the Readme (the desktop's Readme window, `~/README` in the shell, the phone's home page) and `~/contact.txt`.
// Every fact on them comes from the user's CV or from a project's repository (docs/design.md Words).

import type { Locale } from "../i18n/locale.js";

/** A stretch of a line: plain text, or a link (`mailto:` or `https:`) the OS renders as one. */
export type Span = string | { text: string; href: string };

/** A text file, as lines of spans. An empty line is `[]`. */
export type TextFile = readonly (readonly Span[])[];

export const STUDIO_NAME = "Jellycat Studio";

/** The address the site shows, and the one the contact form's message goes to (app/core/contact-handler.ts). */
export const CONTACT_EMAIL = "max@jellycat.fr";

export const GITHUB_URL = "https://github.com/salty-max";

/** The user's profile, as their CV gives it. */
export const LINKEDIN_URL = "https://www.linkedin.com/in/maxblanc";

const email: Span = { text: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` };

/**
 * The Readme's lead: the site's name, whose portfolio it is and what they build, and the address. It reads as a person's portfolio,
 * not a business (docs/design.md Words). The desktop's opening composition places itself by these lines (geometry.ts `studioBody`), so
 * each stays short enough for the Readme's large type; the rest of the Readme follows them (`app/content/studio.md`,
 * app/core/studio-readme.ts).
 */
export const README: TextFile = [
  [STUDIO_NAME],
  [],
  ["I'm Max."],
  ["I design and build web and mobile apps"],
  ["in TypeScript, React and React Native."],
  ["Contact: ", email],
];

/**
 * The lead in French, line for line the English's. The composition is placed by the English lines (geometry.ts `studioBody`), so no
 * French line wraps where the English doesn't: each fits the Readme's text at its narrowest in the large type, 43 characters on a
 * desktop 768px wide.
 */
const README_FR: TextFile = [
  [STUDIO_NAME],
  [],
  ["Je suis Max."],
  ["Je conçois et code des apps web et mobiles"],
  ["en TypeScript, React et React Native."],
  ["Contact\u00a0: ", email],
];

/** The Readme's lead in a language. */
export const studioReadme = (locale: Locale): TextFile => (locale === "fr" ? README_FR : README);

/** What Max builds, the lead's second sentence in one line: the home page's link preview says it (scripts/og.ts). */
export const studioMakes = (locale: Locale) => plainText(studioReadme(locale).slice(3, 5)).replaceAll("\n", " ");

/** `studioMakes` in English. */
export const STUDIO_MAKES = studioMakes("en");

const address = (url: string): Span => ({ text: url.replace(/^https:\/\/(www\.)?/, ""), href: url });

/** `~/contact.txt` in English: a label padded to one column, then the address. */
export const CONTACT: TextFile = [
  ["Email    ", email],
  ["GitHub   ", address(GITHUB_URL)],
  ["LinkedIn ", address(LINKEDIN_URL)],
];

/** `~/contact.txt` in French: the e-mail's label is the contact form's (`E-mail`); GitHub and LinkedIn are names. */
const CONTACT_FR: TextFile = [["E-mail   ", email], CONTACT[1]!, CONTACT[2]!];

/** `~/contact.txt` in a language. */
export const contactFile = (locale: Locale): TextFile => (locale === "fr" ? CONTACT_FR : CONTACT);

/** The file as plain text, each link as its text. */
export function plainText(file: TextFile): string {
  return file.map((line) => line.map((span) => (typeof span === "string" ? span : span.text)).join("")).join("\n");
}
