// The site's mentions légales, one notice per language: what the law asks a site to show about who publishes it and who hosts it,
// and the contact form's privacy notice with them. One set of facts below and a builder per language; every look draws the notice
// in the page's language alone (the desktop's window, the phone's /legal-notice page, the shell's ~/legal-notice.txt).
//
// The law, read 29 Nov 2026 (the sources are quoted in the card's notes):
// - LCEN art. 1-1 II: a person publishing on a non-professional basis may show only the host's name and address, having given the
//   host their identity. That is the site today: its publisher has no registered business (the user's answer, 29 Nov 2026).
// - LCEN art. 1-1 I, once registered: a natural person's name, first names, domicile, phone and registration number; a company's
//   name, siège, phone, registration number and capital; the publication director's name; the host's name, address and phone.
// - LCEN art. 19: an e-mail address too, and the VAT number only if there is one.
// - Loi n° 82-652 art. 93-2: the publication director is the natural person who runs the site, or the company's legal representative.
// - Code de commerce R123-237: an EI's name followed by "EI"; a company registered at the RCS gives "RCS <city>" and its SIREN.
// An address and a phone are on this page and nowhere else: not in the meta, the preview image or the README. Nothing a page
// loads on every address imports this file (the page's name is app/i18n/common.ts's `legalTitle`): the phone loads it with the
// /legal-notice route alone, the desktop with its window and its shell.

import type { Locale } from "../i18n/locale";
import { CONTACT_EMAIL, STUDIO_NAME, type Span, type TextFile } from "./studio";
import { PRIVACY_NOTICE, PRIVACY_NOTICE_FR } from "./privacy";

/** Where the business is registered: the RNE (a liberal or craft activity), or the RCS and its greffe's city (commercial). */
export type Register = { kind: "rne" } | { kind: "rcs"; city: string };

/** A registered publisher: the user as an entrepreneur individuel, or a company with its legal representative. */
export type Business =
  | { kind: "ei"; name: string }
  | { kind: "company"; name: string; form: "SASU" | "SAS" | "EURL" | "SARL"; capital: string; director: { name: string; role: "président" | "gérant" } };

/** What the law asks of a registered publisher, the user's to give on the day. */
export type BusinessFacts = {
  publisher: Business;
  register: Register;
  /**
   * An EI's domicile (LCEN 1-1 I's word; service-public says the business's domiciliation address, which for an EI domiciled at home
   * is the home), or a company's siège social.
   */
  address: string;
  phone: string;
  siren: string;
  /** The intra-community VAT number, only if there is one. */
  vat: string | null;
};

/** Who publishes the site: a private individual on a non-professional basis (LCEN 1-1 II), or a registered business. */
export type LegalFacts = { publisher: { kind: "private" } } | BusinessFacts;

const registered = (facts: LegalFacts): facts is BusinessFacts => facts.publisher.kind !== "private";

/**
 * The facts on the page. Today a private individual (the user closed his company; he'll register an EI with a liberal activity). The
 * day it is registered they become `{ publisher: { kind: "ei", name }, register: { kind: "rne" }, address, phone, siren, vat }`.
 */
export const FACTS: LegalFacts = { publisher: { kind: "private" } };

/**
 * The host, as Vercel's own pages name it (its privacy notice's "Contact Us", 1 Jun 2026; its DPA: "Vercel Inc., a Delaware
 * corporation"). Vercel publishes no phone number on any of its pages: `-` until its support gives one, shown once the publisher is
 * a business (1-1 II asks a private publisher for the host's name and address alone).
 */
export const HOST = { name: "Vercel Inc.", street: "440 N Barranca Ave #4133, Covina, CA 91723", phone: "-" } as const;

/** One heading and its lines. */
export type LegalSection = { heading: string; lines: TextFile };

/** The notice in one language: its title, then its sections. */
export type LegalNotice = { title: string; sections: readonly LegalSection[] };

const email: Span = { text: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` };

// French puts a no-break space before a colon, so the colon never starts a line, and after "n°" and "art.".
const fr = (label: string, value: string) => `${label}\u00a0: ${value}`;

const ROLE_EN = { président: "president", gérant: "managing director" } as const;

/** A private publisher's line: the choice LCEN 1-1 II allows, and that the host holds the identity it asks for. */
const PRIVATE_FR =
  "Ce site est publié par un particulier, à titre non professionnel. L'hébergeur détient l'identité de l'éditeur (loi n°\u00a02004-575 du 21 juin 2004, art.\u00a01-1 II).";
const PRIVATE_EN =
  "This site is published by a private individual, on a non-professional basis. The host holds the publisher's identity (French law n° 2004-575 of 21 June 2004, art. 1-1 II).";

/**
 * The browser storage the site uses: the visitor's own settings (app/core/settings.ts), which stay on the device, and the language they
 * choose (app/i18n/locale.ts), a cookie sent with each request so the edge answers in it. The CNIL exempts both from consent. The user's
 * words, approved 30 Nov 2026, the desktop's icons added as approved 1 Dec 2026 (docs/i18n-plan.md, 5, has both).
 */
const STORAGE_FR =
  "Ce site garde dans votre navigateur les réglages que vous choisissez\u00a0: phosphore, effets, motif du bureau, son et emplacement des icônes du bureau. Ils ne quittent pas votre appareil. La langue que vous choisissez est gardée un an dans un cookie, jc-lang\u00a0; votre navigateur l'envoie avec chaque requête pour que le site vous réponde dans cette langue. Sans ce cookie, le site suit la langue de votre navigateur.";
const STORAGE_EN =
  "This site keeps the settings you choose in your browser: phosphor, effects, desktop pattern, sound and where you put the desktop's icons. They don't leave your device. The language you choose is kept for a year in a cookie, jc-lang; your browser sends it with each request so the site answers in that language. Without it, the site follows your browser's language.";

function french(facts: LegalFacts): LegalNotice {
  const host: TextFile = [[HOST.name], [`${HOST.street}, États-Unis`]];
  const privacy: LegalSection = { heading: "Données personnelles", lines: [...PRIVACY_NOTICE_FR, [STORAGE_FR]] };
  if (!registered(facts)) {
    return {
      title: "Mentions légales",
      sections: [{ heading: "Éditeur", lines: [[PRIVATE_FR], [fr("E-mail", ""), email]] }, { heading: "Hébergeur", lines: host }, privacy],
    };
  }
  const { publisher, register, address, phone, siren, vat } = facts;
  const ei = publisher.kind === "ei";
  return {
    title: "Mentions légales",
    sections: [
      {
        heading: "Éditeur",
        lines: [
          [
            ei
              ? `${STUDIO_NAME} est édité par ${publisher.name} EI.`
              : `${STUDIO_NAME} est édité par ${publisher.name}, ${publisher.form} au capital de ${publisher.capital}\u00a0€.`,
          ],
          [fr(ei ? "Adresse" : "Siège social", address)],
          [fr("Téléphone", phone)],
          [fr("E-mail", ""), email],
          [fr("Immatriculation", register.kind === "rne" ? `RNE, SIREN ${siren}` : `RCS ${register.city} ${siren}`)],
          ...(vat ? [[fr("TVA intracommunautaire", vat)]] : []),
        ],
      },
      { heading: "Directeur de la publication", lines: [[ei ? publisher.name : `${publisher.director.name}, ${publisher.director.role}`]] },
      { heading: "Hébergeur", lines: [...host, [fr("Téléphone", HOST.phone)]] },
      privacy,
    ],
  };
}

function english(facts: LegalFacts): LegalNotice {
  const host: TextFile = [[HOST.name], [`${HOST.street}, United States`]];
  const privacy: LegalSection = { heading: "Personal data", lines: [...PRIVACY_NOTICE, [STORAGE_EN]] };
  if (!registered(facts)) {
    return {
      title: "Legal notice",
      sections: [{ heading: "Publisher", lines: [[PRIVATE_EN], ["Email: ", email]] }, { heading: "Host", lines: host }, privacy],
    };
  }
  const { publisher, register, address, phone, siren, vat } = facts;
  const ei = publisher.kind === "ei";
  return {
    title: "Legal notice",
    sections: [
      {
        heading: "Publisher",
        lines: [
          [
            ei
              ? `${STUDIO_NAME} is published by ${publisher.name} EI.`
              : `${STUDIO_NAME} is published by ${publisher.name}, a ${publisher.form} with a share capital of €${publisher.capital}.`,
          ],
          [`${ei ? "Address" : "Registered office"}: ${address}`],
          [`Phone: ${phone}`],
          ["Email: ", email],
          [`Registration: ${register.kind === "rne" ? `RNE, SIREN ${siren}` : `RCS ${register.city} ${siren}`}`],
          ...(vat ? [[`EU VAT number: ${vat}`]] : []),
        ],
      },
      { heading: "Publication director", lines: [[ei ? publisher.name : `${publisher.director.name}, ${ROLE_EN[publisher.director.role]}`]] },
      { heading: "Host", lines: [...host, [`Phone: ${HOST.phone}`]] },
      privacy,
    ],
  };
}

/** The notice in a language, from the site's facts or the ones given. */
export const legalNotice = (locale: Locale, facts: LegalFacts = FACTS): LegalNotice => (locale === "fr" ? french(facts) : english(facts));

/**
 * The notice in a language as the shell's `~/legal-notice.txt`: written as a README is, `#` before its title and `##` before a
 * heading, a blank line before each heading.
 */
export function legalFile(locale: Locale): TextFile {
  const notice = legalNotice(locale);
  return [[`# ${notice.title}`], ...notice.sections.flatMap((section) => [[], [`## ${section.heading}`], ...section.lines])];
}
