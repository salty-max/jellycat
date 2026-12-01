import { legalNotice } from "../core/legal";
import { pagesFor } from "../core/pages";
import { PRIVACY_NOTICE, PRIVACY_NOTICE_FR } from "../core/privacy";
import { FOLDERS } from "../core/projects";
import { readmeText } from "../core/readme";
import { contactFile, plainText, studioReadme } from "../core/studio";
import { studioRest } from "../core/studio-readme";
import { folderName, KINDS, kindName, LANGUAGE_NAMES } from "./common";
import { DRAWN } from "./drawn";
import { LOCALES } from "./locale";

// The words outside the dictionaries, in each language, held to what VT323 draws (the dictionaries are texts.test.ts's, the projects'
// prose projects.test.ts's, the French READMEs readme-fr.test.ts's): the legal notice, the privacy notice, the studio's Readme and
// contact.txt, the pages' titles and descriptions (drawn into the preview images too), the kinds, the folders and the languages' names.
test.each(LOCALES)("every word outside the dictionaries is drawn in VT323 (%s)", (locale) => {
  const notice = legalNotice(locale);
  const words = [
    notice.title,
    ...notice.sections.flatMap((section) => [section.heading, plainText(section.lines)]),
    plainText(locale === "fr" ? PRIVACY_NOTICE_FR : PRIVACY_NOTICE),
    plainText(studioReadme(locale)),
    readmeText(studioRest(locale)),
    plainText(contactFile(locale)),
    ...pagesFor(locale).flatMap((page) => [page.title, page.description]),
    ...KINDS.map((kind) => kindName(kind, locale)),
    ...FOLDERS.map((folder) => folderName(folder, locale)),
    LANGUAGE_NAMES[locale],
  ];
  for (const text of words) for (const line of text.split("\n")) expect(line, line.slice(0, 60)).toMatch(DRAWN);
});
