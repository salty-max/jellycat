import { CONTACT_EMAIL } from "../../core/studio";
import type { Locale } from "../../i18n/locale";
import { contactText } from "../contact/text";
import type { IconName } from "../icons/names";
import { phoneText } from "./text";

/** A card in a section below the folders, drawn as a project's is: its name (the one link), a dim line, and a line of text. */
export type HomeCard = {
  name: string;
  /** Where the name goes: a page of the site ("/contact") or an https address, which opens in a new tab as every one on the site does. */
  href: string;
  /** The dim line under the name: an address, or what the card is. */
  kind: string;
  description: string;
};

/** A section below the folders: its title bar in inverse video like a folder's, with its icon inverted, then its cards. */
export type HomeSection = {
  /** The section's id, for its heading's. */
  id: string;
  title: string;
  icon: IconName;
  cards: readonly HomeCard[];
};

/**
 * The home page's sections below the folders, in order, in a language. The Lab is the desktop's only (docs/phase-2.md, Q6): the phone's
 * section is one card to Gero Lab, gero's playground in the browser, with the line its README opens on. Contact's is one card to the
 * /contact page.
 */
export function homeSections(locale: Locale): readonly HomeSection[] {
  const t = phoneText[locale];
  const contact = contactText[locale];
  return [
    {
      id: "lab",
      title: t.lab,
      icon: "lab",
      cards: [{ name: "Gero Lab", href: "https://gero-lab.vercel.app", kind: "gero-lab.vercel.app", description: t.labCard }],
    },
    {
      id: "contact",
      title: contact.contact,
      icon: "mail",
      cards: [{ name: contact.contact, href: "/contact", kind: contact.email, description: contact.line(CONTACT_EMAIL) }],
    },
  ];
}
