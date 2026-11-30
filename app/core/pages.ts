import { commonText } from "../i18n/common";
import { DEFAULT_LOCALE, type Locale } from "../i18n/locale";
import { PROJECTS, projectIn } from "./projects";
import { CONTACT_EMAIL, STUDIO_NAME } from "./studio";

// Every page the site has, in one list: the routes' `meta`, the prerender list, the sitemap and the preview images
// (react-router.config.ts) read it, so a new page is one entry here and is listed, prerendered and described everywhere at once. A page
// has one address, served in the visitor's language (docs/i18n-plan.md, 1): its title and description come in each language.

/** The kinds of page, as an OS route's handle names them (app/os/os-route.ts). */
export type PageKind = "home" | "project" | "contact" | "legal";

type PageFields = {
  /** The page's own address, from the site's root: "/", "/projects/hundo". The same in both languages. */
  path: string;
  /** The document's title. */
  title: string;
  /** The meta description, and Open Graph's. */
  description: string;
  /** The language the title and description are in. */
  locale: Locale;
};

/** A page, with what its kind needs besides: a project page names its project. */
export type Page = PageFields & ({ kind: "home" } | { kind: "project"; slug: string } | { kind: "contact" } | { kind: "legal" });

const HOME_DESCRIPTION: Record<Locale, string> = {
  en: "Max's portfolio: web and mobile apps in TypeScript, React and React Native, World of Warcraft addons, engines and tools.",
  fr: "Le portfolio de Max\u00a0: des applications web et mobiles en TypeScript, React et React Native, des addons World of Warcraft, des moteurs et des outils.",
};

const CONTACT_DESCRIPTION: Record<Locale, string> = {
  en: `A message from this page goes by email to ${CONTACT_EMAIL}.`,
  fr: `Un message depuis cette page part par e-mail à ${CONTACT_EMAIL}.`,
};

/**
 * The mentions légales' name in French, everywhere the French is named. Here and not in app/core/legal.ts, so the pages every address
 * loads don't bring the notices with them. The name in each language is app/i18n/common.ts's `legalTitle`.
 */
export const LEGAL_TITLE = commonText.fr.legalTitle;

/** The page's description names what the page holds and nothing of it: the address and the phone stay on the page. */
const LEGAL_DESCRIPTION: Record<Locale, string> = {
  en: "Legal notice for jellycat.fr: the publisher, the host and personal data.",
  fr: "Mentions légales de jellycat.fr\u00a0: l'éditeur, l'hébergeur et les données personnelles.",
};

/** Every page in a language, in the sitemap's order: the home page, each project's in the data's order, the contact page, the mentions. */
export function pagesFor(locale: Locale): readonly Page[] {
  return [
    { kind: "home", path: "/", title: STUDIO_NAME, description: HOME_DESCRIPTION[locale], locale },
    ...PROJECTS.map((project): Page => ({
      kind: "project",
      slug: project.slug,
      path: `/projects/${project.slug}`,
      title: `${project.name} · ${STUDIO_NAME}`,
      description: projectIn(project, locale).description,
      locale,
    })),
    { kind: "contact", path: "/contact", title: `Contact · ${STUDIO_NAME}`, description: CONTACT_DESCRIPTION[locale], locale },
    { kind: "legal", path: "/legal-notice", title: `${commonText[locale].legalTitle} · ${STUDIO_NAME}`, description: LEGAL_DESCRIPTION[locale], locale },
  ];
}

const BY_LOCALE: Readonly<Record<Locale, readonly Page[]>> = { en: pagesFor("en"), fr: pagesFor("fr") };

/** Every page, in English: the prerender list and the sitemap (each address once, whatever its languages). */
export const PAGES: readonly Page[] = BY_LOCALE.en;

/** The home page, in English. */
export const HOME_PAGE: Page = PAGES[0];

/** The contact page: the phone's form, and on the desktop the address that opens the Contact window. */
export const CONTACT_PAGE: Page = PAGES.find((page) => page.kind === "contact")!;

/** The mentions légales: the phone's page, and on the desktop the address that opens their window. */
export const LEGAL_PAGE: Page = PAGES.find((page) => page.kind === "legal")!;

/** The page at this address in a language, if the site has one. */
export function pageByPath(path: string, locale: Locale = DEFAULT_LOCALE): Page | undefined {
  return BY_LOCALE[locale].find((page) => page.path === path);
}
