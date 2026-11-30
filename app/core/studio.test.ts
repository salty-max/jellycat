import { CHROME, opening, STUDIO_TYPE } from "../os/desktop/windows/geometry";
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
  expect(studioMakes("fr")).toBe("Je conçois et code des apps web et mobiles en TypeScript, React et React Native.");
});

test("the Readme's lead is the name, whose portfolio it is and what they build, and the address last", () => {
  expect(plainText(README)).toBe(
    ["Jellycat Studio", "", "I'm Max.", "I design and build web and mobile apps", "in TypeScript, React and React Native.", `Contact: ${CONTACT_EMAIL}`].join("\n"),
  );
});

test("the French lead is the English's line for line, its colon after a no-break space", () => {
  expect(studioReadme("en")).toBe(README);
  expect(plainText(studioReadme("fr"))).toBe(
    ["Jellycat Studio", "", "Je suis Max.", "Je conçois et code des apps web et mobiles", "en TypeScript, React et React Native.", `Contact\u00a0: ${CONTACT_EMAIL}`].join("\n"),
  );
});

/** How many rows lines take in a text `fits` characters wide, each wrapped at its spaces, as the Readme window wraps them. */
const rows = (lines: readonly string[], fits: number) =>
  lines.reduce((count, line) => {
    let taken = 1;
    let used = 0;
    for (const word of line.split(" ")) {
      const need = used ? used + 1 + word.length : word.length;
      if (need > fits && used) {
        taken++;
        used = word.length;
      } else used = need;
    }
    return count + taken;
  }, 0);

test("at every desktop size the French lead takes the rows the English does, so Projects, placed by the English, stays under it", () => {
  const lead = (locale: "en" | "fr") => plainText(studioReadme(locale)).split("\n").slice(1);
  for (let w = 768; w <= 1200; w += 8) {
    for (let h = 520; h <= 1200; h += 40) {
      const readme = opening({ w, h }).readme;
      const fits = Math.floor((readme.w - CHROME.w - 60) / STUDIO_TYPE[readme.type].char);
      expect(rows(lead("fr"), fits), `${w}x${h}`).toBe(rows(lead("en"), fits));
    }
  }
});

test("the site's address is https with no trailing slash", () => {
  expect(SITE_URL).toMatch(/^https:\/\/[^/\s]+$/);
});
