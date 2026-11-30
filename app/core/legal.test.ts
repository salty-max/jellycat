import { LOCALE_COOKIE } from "../i18n/locale";
import { FACTS, HOST, LEGAL_FILE, LEGAL_NOTICES, legalNotices, type BusinessFacts, type LegalNotice } from "./legal";
import { LEGAL_TITLE } from "./pages";
import { PRIVACY_NOTICE, PRIVACY_NOTICE_FR } from "./privacy";
import { CONTACT_EMAIL, plainText } from "./studio";

const NBSP = "\u00a0";

/** A notice as headings and their lines in plain text, a link as its words. */
const outline = (notice: LegalNotice) => notice.sections.map((section) => [section.heading, ...section.lines.map((line) => plainText([line]))]);

// The user's approved words, 30 Nov 2026 (docs/i18n-plan.md, 5): the settings, and the language's cookie.
const STORAGE_FR = `Ce site garde dans votre navigateur les réglages que vous choisissez${NBSP}: phosphore, effets, motif du bureau et son. Ils ne quittent pas votre appareil. La langue que vous choisissez est gardée un an dans un cookie, jc-lang${NBSP}; votre navigateur l'envoie avec chaque requête pour que le site vous réponde dans cette langue. Sans ce cookie, le site suit la langue de votre navigateur.`;
const STORAGE_EN =
  "This site keeps the settings you choose in your browser: phosphor, effects, desktop pattern and sound. They don't leave your device. The language you choose is kept for a year in a cookie, jc-lang; your browser sends it with each request so the site answers in that language. Without it, the site follows your browser's language.";

/** The day the EI is registered: the shape the facts take then, with made-up values. */
const ei: BusinessFacts = { publisher: { kind: "ei", name: "A Name" }, register: { kind: "rne" }, address: "1 rue X", phone: "00", siren: "123", vat: null };

const company: BusinessFacts = {
  publisher: { kind: "company", name: "Jellycat", form: "SASU", capital: "1 000", director: { name: "A Name", role: "président" } },
  register: { kind: "rcs", city: "Avignon" },
  address: "1 rue X",
  phone: "00",
  siren: "123",
  vat: null,
};

test("the French comes first, then the English, each in its own language", () => {
  expect(LEGAL_NOTICES.map((notice) => [notice.lang, notice.title])).toEqual([
    ["fr", "Mentions légales"],
    ["en", "Legal notice"],
  ]);
  expect(LEGAL_TITLE).toBe("Mentions légales");
});

test("today the publisher is a private individual, on a non-professional basis (LCEN 1-1 II)", () => {
  expect(FACTS).toEqual({ publisher: { kind: "private" } });
});

test("the French notice today: the publisher's line and e-mail, the host's name and address, the personal data", () => {
  expect(outline(LEGAL_NOTICES[0])).toEqual([
    [
      "Éditeur",
      `Ce site est publié par un particulier, à titre non professionnel. L'hébergeur détient l'identité de l'éditeur (loi n°${NBSP}2004-575 du 21 juin 2004, art.${NBSP}1-1 II).`,
      `E-mail${NBSP}: max@jellycat.fr`,
    ],
    ["Hébergeur", "Vercel Inc.", "440 N Barranca Ave #4133, Covina, CA 91723, États-Unis"],
    ["Données personnelles", ...PRIVACY_NOTICE_FR.map((line) => plainText([line])), STORAGE_FR],
  ]);
});

test("the English notice today says the same", () => {
  expect(outline(LEGAL_NOTICES[1])).toEqual([
    [
      "Publisher",
      "This site is published by a private individual, on a non-professional basis. The host holds the publisher's identity (French law n° 2004-575 of 21 June 2004, art. 1-1 II).",
      "Email: max@jellycat.fr",
    ],
    ["Host", "Vercel Inc.", "440 N Barranca Ave #4133, Covina, CA 91723, United States"],
    ["Personal data", ...PRIVACY_NOTICE.map((line) => plainText([line])), STORAGE_EN],
  ]);
});

test("today's notices carry no address, no phone and no publication director: 1-1 II asks for the host's name and address alone", () => {
  const all = LEGAL_NOTICES.map((notice) => notice.sections.map((section) => [section.heading, plainText(section.lines)].join("\n")).join("\n")).join("\n");
  expect(all).not.toMatch(/Téléphone|Phone|Adresse|Address|Directeur|director|SIREN|placeholder/);
});

test("the day the EI is registered, only the facts change: its name and EI, address, phone, e-mail, RNE and SIREN, the director, the host's phone", () => {
  const [french, english] = legalNotices(ei).map(outline);
  expect(french).toEqual([
    [
      "Éditeur",
      "Jellycat Studio est édité par A Name EI.",
      `Adresse${NBSP}: 1 rue X`,
      `Téléphone${NBSP}: 00`,
      `E-mail${NBSP}: max@jellycat.fr`,
      `Immatriculation${NBSP}: RNE, SIREN 123`,
    ],
    ["Directeur de la publication", "A Name"],
    ["Hébergeur", "Vercel Inc.", "440 N Barranca Ave #4133, Covina, CA 91723, États-Unis", `Téléphone${NBSP}: -`],
    ["Données personnelles", ...PRIVACY_NOTICE_FR.map((line) => plainText([line])), STORAGE_FR],
  ]);
  expect(english).toEqual([
    ["Publisher", "Jellycat Studio is published by A Name EI.", "Address: 1 rue X", "Phone: 00", "Email: max@jellycat.fr", "Registration: RNE, SIREN 123"],
    ["Publication director", "A Name"],
    ["Host", "Vercel Inc.", "440 N Barranca Ave #4133, Covina, CA 91723, United States", "Phone: -"],
    ["Personal data", ...PRIVACY_NOTICE.map((line) => plainText([line])), STORAGE_EN],
  ]);
  const withVat = legalNotices({ ...ei, vat: "FR00123" }).map(outline);
  expect(withVat[0][0].at(-1)).toBe(`TVA intracommunautaire${NBSP}: FR00123`);
  expect(withVat[1][0].at(-1)).toBe("EU VAT number: FR00123");
});

test("a company registered at the RCS: its form and capital, its siège, the RCS and its city, its président or gérant as director", () => {
  const [french, english] = legalNotices(company).map(outline);
  expect(french[0]).toEqual([
    "Éditeur",
    `Jellycat Studio est édité par Jellycat, SASU au capital de 1 000${NBSP}€.`,
    `Siège social${NBSP}: 1 rue X`,
    `Téléphone${NBSP}: 00`,
    `E-mail${NBSP}: max@jellycat.fr`,
    `Immatriculation${NBSP}: RCS Avignon 123`,
  ]);
  expect(french[1]).toEqual(["Directeur de la publication", "A Name, président"]);
  expect(english[0]).toEqual([
    "Publisher",
    "Jellycat Studio is published by Jellycat, a SASU with a share capital of €1 000.",
    "Registered office: 1 rue X",
    "Phone: 00",
    "Email: max@jellycat.fr",
    "Registration: RCS Avignon 123",
  ]);
  expect(english[1]).toEqual(["Publication director", "A Name, president"]);
  const gerant = legalNotices({ ...company, publisher: { ...company.publisher, form: "EURL", director: { name: "B", role: "gérant" } } } as BusinessFacts);
  expect(outline(gerant[1])[1]).toEqual(["Publication director", "B, managing director"]);
});

test("the e-mail is CONTACT_EMAIL as a mailto link, in both notices", () => {
  for (const notice of LEGAL_NOTICES) {
    expect(notice.sections[0].lines.flat(), notice.lang).toContainEqual({ text: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` });
  }
});

test("the host is Vercel as its own pages name it, its phone `-` as Vercel publishes none", () => {
  expect(HOST).toEqual({ name: "Vercel Inc.", street: "440 N Barranca Ave #4133, Covina, CA 91723", phone: "-" });
});

test("the storage line names the settings and the language's cookie: the site keeps nothing else in the browser", () => {
  const lines = LEGAL_NOTICES.map((notice) => plainText([notice.sections.at(-1)!.lines.at(-1)!]));
  expect(lines).toEqual([STORAGE_FR, STORAGE_EN]);
  for (const line of lines) {
    expect(line).not.toMatch(/boot|démarrage|session/i);
    expect(line).toMatch(/cookie/i);
    expect(line).toContain(LOCALE_COOKIE);
  }
});

test("no em dash or en dash, and every French colon after a no-break space", () => {
  const all = [...LEGAL_NOTICES, ...legalNotices(ei)].flatMap((notice) => notice.sections.flatMap((section) => [section.heading, plainText(section.lines)])).join("\n");
  expect(all).not.toMatch(/[\u2014\u2013]/);
  for (const notice of [LEGAL_NOTICES[0], legalNotices(ei)[0]]) expect(plainText(notice.sections.flatMap((section) => section.lines))).not.toMatch(/[^\u00a0]:/);
});

test("~/legal-notice.txt is the notices written as a README: `#` titles, `##` headings, a blank line before each", () => {
  const lines = LEGAL_FILE.map((line) => plainText([line]));
  expect(lines.slice(0, 4)).toEqual(["# Mentions légales", "", "## Éditeur", plainText([LEGAL_NOTICES[0].sections[0].lines[0]])]);
  expect(lines.filter((line) => line.startsWith("#"))).toEqual([
    "# Mentions légales",
    "## Éditeur",
    "## Hébergeur",
    "## Données personnelles",
    "# Legal notice",
    "## Publisher",
    "## Host",
    "## Personal data",
  ]);
  for (const [index, line] of lines.entries()) if (index && line.startsWith("#")) expect(lines[index - 1], line).toBe("");
  expect(LEGAL_FILE.flat()).toContainEqual({ text: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` });
});
