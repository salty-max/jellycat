// The build's own facts, written in at build (`scripts/build-facts.ts`, a Vite `define` in vite.config.ts and vitest.config.ts): the
// commit the site was built from, when it was built, and what the visitor's browser runs (About's credits). `uname -v` and both Abouts
// read them; nothing else does, so the page carries none of it: they come in the desktop's chunk and the phone's sheets'.

/** One line of the credits: a library or a font, its installed version (none for the font), its licence by name. */
export type Credit = { name: string; version: string | null; licence: string };

export type BuildFacts = {
  /** The commit's short sha (`d74a2b3`), `-` when the build could not tell. */
  commit: string;
  /** When the build ran, as an ISO time; null when unknown. */
  time: string | null;
  credits: readonly Credit[];
};

declare const __JELLY_BUILD__: BuildFacts;

/** The facts, or `-` and nothing where no build wrote them (a tool that doesn't load the define). */
export const BUILD: BuildFacts = typeof __JELLY_BUILD__ === "undefined" ? { commit: "-", time: null, credits: [] } : __JELLY_BUILD__;

/** A credit as both Abouts write it: `React 19.3.1`, `VT323`. */
export const creditName = ({ name, version }: Credit) => (version ? `${name} ${version}` : name);
