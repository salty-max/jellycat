import { HOME_PAGE, pageByPath } from "./pages";
import { readmeText, type Block } from "./readme";
import { CONTACT, contactFile, LINKEDIN_URL, plainText, README, studioReadme } from "./studio";
import { STUDIO_REST, studioRest } from "./studio-readme";

const FRENCH = studioRest("fr");

/** A block's words: a heading's, a paragraph's, each of a list's items. */
const words = (block: Block): string[] => {
  if (block.kind === "list") return block.items.map((item) => item.map((part) => part.text).join(""));
  if (block.kind === "paragraph") return [block.content.map((part) => part.text).join("")];
  return [block.text];
};

test("the rest has no title, and its headings are Experience, Skills and Languages", () => {
  expect(STUDIO_REST.some((block) => block.kind === "title")).toBe(false);
  expect(STUDIO_REST.filter((block) => block.kind === "heading").map((block) => block.kind === "heading" && block.text)).toEqual([
    "Experience",
    "Skills",
    "Languages",
  ]);
});

test("it opens on the projects folder, before the experience", () => {
  expect(STUDIO_REST[0]).toEqual({
    kind: "paragraph",
    content: [{ kind: "text", text: "My own projects are in the projects folder: web apps, World of Warcraft addons, engines and tools, each with its README." }],
  });
});

test("the experience is the roles from 2020, newest first, each by its years, then one line for the years before", () => {
  const at = STUDIO_REST.findIndex((block) => block.kind === "heading" && block.text === "Experience");
  const list = STUDIO_REST[at + 1];
  expect(list.kind).toBe("list");
  const items = list.kind === "list" ? list.items.map((item) => item.map((part) => part.text).join("")) : [];
  expect(items.map((item) => item.split(". ")[0])).toEqual([
    "2026, GeoRide, senior front-end developer",
    "2023–2026, HeX Group, senior software engineer",
    "2023, PhantomBuster, staff engineer",
    "2021–2023, Zeloce, senior front-end developer",
    "2020–2021, JULOA, fullstack developer",
    "From 2014 to 2019: web development and design at Vox.fr, NoCoffee and Facilecomm, and Jellycat Studio's first websites for clients.",
  ]);
});

test("no month, no count of years, no personal detail", () => {
  const text = readmeText(STUDIO_REST);
  expect(text).not.toMatch(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\b/);
  expect(text).not.toMatch(/\d+ years/);
});

test("the site gives no phone, no city and no surname, but in the LinkedIn address the user chose to show", () => {
  const shipped = [
    plainText(README),
    readmeText(STUDIO_REST),
    plainText(CONTACT),
    HOME_PAGE.description,
    plainText(studioReadme("fr")),
    readmeText(FRENCH),
    plainText(contactFile("fr")),
    pageByPath("/", "fr")!.description,
  ].join("\n");
  expect(shipped).not.toMatch(/\+33|\b0[67](\s?\d\d){4}\b|albi|occitanie|toulouse|paris|p[ée]rigueux|lab[eè]ge|joinville/i);
  expect(shipped.replaceAll(LINKEDIN_URL.replace(/^https:\/\/www\./, ""), "")).not.toMatch(/blanc/i);
  expect(plainText(CONTACT)).toContain("linkedin.com/in/maxblanc");
});

test("the French rest is the English's block for block: Expérience, Compétences and Langues, each list as long", () => {
  expect(FRENCH).not.toBe(STUDIO_REST);
  expect(FRENCH.map((block) => block.kind)).toEqual(STUDIO_REST.map((block) => block.kind));
  expect(FRENCH.map((block) => words(block).length)).toEqual(STUDIO_REST.map((block) => words(block).length));
  expect(FRENCH.filter((block) => block.kind === "heading").map((block) => block.kind === "heading" && block.text)).toEqual(["Expérience", "Compétences", "Langues"]);
  expect(words(FRENCH[0])).toEqual([
    "Mes propres projets sont dans le dossier Projets\u00a0: applications web, addons World of Warcraft, moteurs et outils, chacun avec son README.",
  ]);
});

test("the French experience: the same roles, by the same years, each named as the English names it", () => {
  const at = FRENCH.findIndex((block) => block.kind === "heading" && block.text === "Expérience");
  expect(words(FRENCH[at + 1]).map((item) => item.split(". ")[0])).toEqual([
    "2026, GeoRide, développeur front-end senior",
    "2023–2026, HeX Group, ingénieur logiciel senior",
    "2023, PhantomBuster, staff engineer",
    "2021–2023, Zeloce, développeur front-end senior",
    "2020–2021, JULOA, développeur fullstack",
    "De 2014 à 2019\u00a0: développement web et design chez Vox.fr, NoCoffee et Facilecomm, et les premiers sites de Jellycat Studio pour des clients.",
  ]);
});

// The English words a capital starts that French writes its own way; every other name (an employer, a product, a stack, a year) is
// in the French block or item at the same place, whatever its case.
const TRANSLATED = new Set(["My", "Experience", "I", "From", "Front", "Back", "Languages", "Skills", "French", "English", "Japanese", "UI", "APIs"]);

test("the French names every employer, product, stack and year the English names, in the same place", () => {
  const english = STUDIO_REST.flatMap(words);
  const french = FRENCH.flatMap(words);
  for (const [index, line] of english.entries()) {
    const names = (line.match(/[A-Z0-9][\w./+-]*/g) ?? []).filter((name) => !TRANSLATED.has(name.replace(/[.,]$/, "")));
    for (const name of names) {
      const word = name.replace(/[.,]$/, "").replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
      expect(french[index], name).toMatch(new RegExp(`(^|[^\\p{L}])${word}($|[^\\p{L}])`, "iu"));
    }
  }
});

test("the French is typeset as French: a no-break space before each colon, straight apostrophes, no narrow space", () => {
  const text = readmeText(FRENCH);
  expect(text).not.toMatch(/[^\u00a0]:/);
  expect(text).not.toMatch(/[\u202f\u2019\u2014]/);
  expect(text).toContain("J'ai conçu");
});
