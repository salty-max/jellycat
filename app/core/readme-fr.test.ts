import { createHash } from "node:crypto";
import { PROJECTS } from "./projects";
import { loadReadme, parseReadme, README_SLUGS_FR, readmeText, slugOf, type Block, type Inline } from "./readme";

// Each French README, `app/content/readme/fr/<slug>.md` (docs/i18n-plan.md, 3), is held to its English: the same blocks in the same
// order, the same code spans and links, and a `.sha256` beside it naming the English it was translated from, so an English README
// updated from its project's repository fails here until its French is read again. Whatever French files exist are checked: a project
// with none is read in English (readme.ts).
const glob = (files: Record<string, string>) => new Map(Object.entries(files).map(([path, source]) => [slugOf(path), source]));
const ENGLISH = glob(import.meta.glob<string>("../content/readme/*.md", { query: "?raw", import: "default", eager: true }));
const FRENCH = glob(import.meta.glob<string>("../content/readme/fr/*.md", { query: "?raw", import: "default", eager: true }));
const HASHES = new Map(
  Object.entries(import.meta.glob<string>("../content/readme/fr/*.sha256", { query: "?raw", import: "default", eager: true })).map(([path, hash]) => [
    path.slice(path.lastIndexOf("/") + 1, -".sha256".length),
    hash,
  ]),
);

// The English README's two sections, in French, the same in every file.
const SECTIONS = ["Comment c'est construit", "Comment c'est vérifié"];

// What a VT323 line can draw (app/i18n/texts.test.ts holds the dictionaries to the same set).
const DRAWN = /^[ -~\u00a0-\u00ff\u0152\u0153\u2013\u2014\u2018\u2019\u201c\u201d\u2026\u20ac]*$/;

// The site's words rule, as readme.test.ts holds the English to it: no em dash, nothing private.
const BANNED = [/—/, /~\/|\/Users\//];

// French typography: a no-break space before : ; ! ? % and », and after «. Curly quotes and apostrophes are refused: the site's French
// writes them straight, as app/core/legal.ts does.
const UNSPACED = /(?<!\u00a0)[:;!?%»]|«(?!\u00a0)/;
const CURLY = /[\u2018\u2019\u201c\u201d]/;

// Names that keep their English colon unspaced, the colon being part of the name. A README naming another adds it here.
const COLON_NAMES = ["Hollow Knight: Silksong", "World of Warcraft: Forever"];

/**
 * A block's code spans and links in order, each as what it points to: a code span's text, a link's address, a project's slug and
 * words (every English README names a project by its name, which a translation keeps).
 */
const anchors = (block: Block) =>
  (block.kind === "list" ? block.items.flat() : block.kind === "paragraph" ? block.content : []).flatMap((part: Inline) => {
    if (part.kind === "code") return [`code ${part.text}`];
    if (part.kind === "link") return [`link ${part.href}`];
    if (part.kind === "project") return [`project /projects/${part.slug} ${part.text}`];
    return [];
  });

/** A block's kind, with a list's item count. */
const shape = (block: Block) => (block.kind === "list" ? `list of ${block.items.length}` : block.kind);

/** The text a reader reads, the code spans left out: where French typography applies. */
const prose = (blocks: readonly Block[]) =>
  blocks.flatMap((block) => {
    if (block.kind === "title" || block.kind === "heading") return [block.text];
    const parts = block.kind === "list" ? block.items.flat() : block.content;
    return parts.filter((part) => part.kind !== "code").map((part) => part.text);
  });

test("every French README has its source hash, every hash its French README, and each is a project's", () => {
  expect([...HASHES.keys()].sort()).toEqual([...FRENCH.keys()].sort());
  expect([...README_SLUGS_FR].sort()).toEqual([...FRENCH.keys()].sort());
  for (const slug of FRENCH.keys()) expect(ENGLISH.has(slug), slug).toBe(true);
});

test("loadReadme gives a French page the French where it's written and the English elsewhere", async () => {
  const french = [...FRENCH.keys()][0];
  if (french) {
    expect(await loadReadme(french, "fr")).toEqual(parseReadme(FRENCH.get(french)!, french));
    expect(await loadReadme(french, "en")).toEqual(parseReadme(ENGLISH.get(french)!, french));
  }
  const english = PROJECTS.map((p) => p.slug).find((slug) => !FRENCH.has(slug));
  if (english) expect(await loadReadme(english, "fr")).toEqual(parseReadme(ENGLISH.get(english)!, english));
});

describe.each([...FRENCH.keys()].sort())("fr/%s.md", (slug) => {
  const file = `app/content/readme/fr/${slug}.md`;
  const source = FRENCH.get(slug)!;
  const english = parseReadme(ENGLISH.get(slug)!, `app/content/readme/${slug}.md`);

  test("was translated from the English README as it is now: its .sha256 is the English file's", () => {
    const written = HASHES.get(slug)!;
    const how = `shasum -a 256 app/content/readme/${slug}.md | cut -d' ' -f1 > app/content/readme/fr/${slug}.sha256`;
    expect(written, `fr/${slug}.sha256 holds the hex alone and a newline: ${how}`).toMatch(/^[0-9a-f]{64}\n$/);
    const hash = createHash("sha256").update(ENGLISH.get(slug)!).digest("hex");
    expect(written.trim(), `${file}: the English changed since its French was written; read it again, then ${how}`).toBe(hash);
  });

  test("parses, into the English's blocks in the same order, a list with as many items", () => {
    const blocks = parseReadme(source, file);
    expect(blocks.map(shape)).toEqual(english.map(shape));
  });

  test("keeps the English's code spans and links, block by block, in the same order", () => {
    const blocks = parseReadme(source, file);
    blocks.forEach((block, i) => expect(anchors(block), `${file}, block ${i + 1}`).toEqual(anchors(english[i])));
  });

  test("keeps the project's name as its title, opens with what it is, and has the two sections", () => {
    const blocks = parseReadme(source, file);
    const name = PROJECTS.find((p) => p.slug === slug)!.name;
    expect(blocks[0]).toEqual({ kind: "title", text: name });
    expect(readmeText([blocks[1]]).startsWith(`${name} est `), readmeText([blocks[1]])).toBe(true);
    expect(blocks.flatMap((block) => (block.kind === "heading" ? [block.text] : []))).toEqual(SECTIONS);
  });

  test("is set in French typography that VT323 draws: no-break spaces, none narrow, straight quotes, no em dash, nothing private", () => {
    const blocks = parseReadme(source, file);
    expect(source).not.toMatch(/\u202f/);
    for (const text of prose(blocks)) {
      expect(text, file).toMatch(DRAWN);
      expect(text, file).not.toMatch(CURLY);
      expect(
        COLON_NAMES.reduce((rest, name) => rest.replaceAll(name, ""), text),
        `${file}: a no-break space goes before : ; ! ? % \u00bb and after \u00ab`,
      ).not.toMatch(UNSPACED);
      for (const rule of BANNED) expect(text, file).not.toMatch(rule);
    }
  });
});
