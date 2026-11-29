import { HOME_PAGE } from "./pages";
import { readmeText } from "./readme";
import { CONTACT, LINKEDIN_URL, plainText, README } from "./studio";
import { STUDIO_REST } from "./studio-readme";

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
  const shipped = [plainText(README), readmeText(STUDIO_REST), plainText(CONTACT), HOME_PAGE.description].join("\n");
  expect(shipped).not.toMatch(/\+33|\b0[67](\s?\d\d){4}\b|albi|occitanie|toulouse|paris|p[ée]rigueux|lab[eè]ge|joinville/i);
  expect(shipped.replace(LINKEDIN_URL.replace(/^https:\/\/www\./, ""), "")).not.toMatch(/blanc/i);
  expect(plainText(CONTACT)).toContain("linkedin.com/in/maxblanc");
});
