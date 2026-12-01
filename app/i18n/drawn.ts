// What VT323 draws (its latin file's character map, `vt323-latin-400-normal.woff`, read with opentype.js on 30 Nov 2026): printable
// ASCII, Latin-1 (the no-break space and the French letters among them), Œ œ, the curly quotes, the en and em dashes, the ellipsis and
// €. It has no U+202F, the narrow no-break space `Intl.NumberFormat("fr")` writes (app/i18n/format.ts swaps it). The tests hold the
// site's words to it: the dictionaries (texts.test.ts), the projects' prose (projects.test.ts), the French READMEs (readme-fr.test.ts),
// and the notices, the studio's files, the pages, the kinds, the folders and the languages' names (drawn.test.ts). scripts/og.ts reads
// the font itself for the preview images.

/** A string VT323 draws whole. */
export const DRAWN = /^[ -~\u00a0-\u00ff\u0152\u0153\u2013\u2014\u2018\u2019\u201c\u201d\u2026\u20ac]*$/;
