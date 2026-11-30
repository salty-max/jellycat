import { STUDIO_NAME } from "../core/studio";
import type { Locale } from "../i18n/locale";
import { texts } from "../i18n/text";

/** The not-found screen's words, and the root's error screen's. */
export const screenText = texts(
  {
    notFound: "There's no page at this address.",
    home: "Go to the home page",
    notFoundTitle: "Page not found",
    error: "Something went wrong",
    reload: "Reload the page to start again.",
  },
  {
    notFound: "Il n'y a pas de page à cette adresse.",
    home: "Aller à la page d'accueil",
    notFoundTitle: "Page introuvable",
    error: "Une erreur s'est produite",
    reload: "Rechargez la page pour recommencer.",
  },
);

/** The head of an address with no page: its title, and kept out of search engines. */
export const notFoundMeta = (locale: Locale) => [{ title: `${screenText[locale].notFoundTitle} · ${STUDIO_NAME}` }, { name: "robots", content: "noindex" }];
