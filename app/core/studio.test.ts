import { SITE_URL } from "./site";
import { CONTACT, CONTACT_EMAIL, contactFile, plainText, README, STUDIO_MAKES, studioMakes, studioReadme, type TextFile } from "./studio";

const links = (file: TextFile) => file.flat().filter((span) => typeof span !== "string");

/** Every file of the studio's here, in both languages. */
const FILES = [README, CONTACT, studioReadme("fr"), contactFile("fr")];

test("the Readme and contact.txt carry the address as a mailto link, in both languages", () => {
  for (const file of FILES) {
    expect(links(file)).toContainEqual({ text: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` });
  }
});

test("every link is mailto or https, and no span is empty", () => {
  for (const file of FILES) {
    for (const span of file.flat()) {
      if (typeof span === "string") expect(span).not.toBe("");
      else expect(span.href).toMatch(/^(mailto:[^\s@]+@[^\s@]+|https:\/\/\S+)$/);
    }
  }
});

test("no placeholder address is left", () => {
  expect(FILES.map(plainText).join("\n")).not.toMatch(/placeholder|your-domain/);
});

test("plain text shows links as their text", () => {
  expect(plainText(CONTACT)).toBe(`Email    ${CONTACT_EMAIL}\nGitHub   github.com/salty-max\nLinkedIn linkedin.com/in/maxblanc`);
});

test("contact.txt in each language: the e-mail's label in it, GitHub and LinkedIn names, the addresses in one column", () => {
  expect(contactFile("en")).toBe(CONTACT);
  expect(plainText(contactFile("fr"))).toBe(`E-mail   ${CONTACT_EMAIL}\nGitHub   github.com/salty-max\nLinkedIn linkedin.com/in/maxblanc`);
  expect(contactFile("fr").flat().filter((span) => typeof span !== "string")).toEqual(CONTACT.flat().filter((span) => typeof span !== "string"));
});

test("what the studio makes is the lead's second sentence", () => {
  expect(STUDIO_MAKES).toBe("I design and build web and mobile apps in TypeScript, React and React Native.");
  expect(studioMakes("en")).toBe(STUDIO_MAKES);
  expect(studioMakes("fr")).toBe("Je conçois et développe des applications web et mobiles en TypeScript, React et React Native.");
});

test("the Readme's lead is the name, whose portfolio it is and what they build, and the address last", () => {
  expect(plainText(README)).toBe(
    ["Jellycat Studio", "", "I'm Max.", "I design and build web and mobile apps", "in TypeScript, React and React Native.", `Contact: ${CONTACT_EMAIL}`].join("\n"),
  );
});

test("the French lead is the English's line for line, its colon after a no-break space", () => {
  expect(studioReadme("en")).toBe(README);
  expect(plainText(studioReadme("fr"))).toBe(
    ["Jellycat Studio", "", "Je suis Max.", "Je conçois et développe des applications web et mobiles", "en TypeScript, React et React Native.", `Contact\u00a0: ${CONTACT_EMAIL}`].join("\n"),
  );
});

test("the site's address is https with no trailing slash", () => {
  expect(SITE_URL).toMatch(/^https:\/\/[^/\s]+$/);
});
