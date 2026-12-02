// What the shell's commands print (docs/i18n-plan.md, 2): the help's descriptions, the welcome, the last login and every message. The
// commands, their options and arguments, and the paths are names and stay English (`theme green`, `~/projects`); a placeholder in the
// help (`<file>`) is a word and is translated. The French messages follow GNU's French: the program's name and its colon, then the
// message, its own colons with a no-break space before them (`jsh: foo : commande introuvable`).

import type { Locale } from "../i18n/locale";
import { texts } from "../i18n/text";

export const shellText = texts(
  {
    /** The help's placeholders, in the synopses' column: `ls [dir]`, `cat <file>`. */
    argDir: "dir",
    argFile: "file",
    argProject: "project",
    argName: "name",
    argColor: "color",
    /** The help's descriptions, one per command. */
    helpLs: "list a directory",
    helpCd: "change directory",
    helpCat: "print a file",
    helpLess: "open a file",
    helpOpen: "show a project",
    helpView: "screenshot viewer",
    helpGero: "open the Lab",
    helpGeroRun: "run a Lab program",
    helpGeroHelp: "list the programs",
    helpTree: "show ~/projects as a tree",
    helpBrowse: "two-pane file browser (q to quit)",
    helpTheme: "green, amber or white",
    helpCrt: "CRT effects",
    helpLang: "the site's language",
    /** The welcome, after a login or a page load: the studio's name, then the commands to try. */
    welcome: (studio: string) => `${studio}. Type help for the commands, or click a name.`,
    tryThese: "Try: ",
    /** `Last login: Fri Nov 20 2026 02:55 on tty1`, the date as `formatLogin` writes it. */
    lastLogin: (date: string) => `Last login: ${date} on tty1`,
    commandNotFound: (name: string) => `jsh: ${name}: command not found`,
    /** `cat: nope: No such file or directory`, `cd: nope: …`. */
    noSuchFile: (program: string, target: string) => `${program}: ${target}: No such file or directory`,
    lsNoSuchFile: (target: string) => `ls: cannot access '${target}': No such file or directory`,
    isDirectory: (program: string, target: string) => `${program}: ${target}: Is a directory`,
    notDirectory: (program: string, target: string) => `${program}: ${target}: Not a directory`,
    missingFile: (program: string) => `${program}: missing file operand`,
    /** `open: name a project, for example: open hundo`, the example a command after it. */
    nameProject: (program: string) => `${program}: name a project, for example: `,
    noProject: (program: string, query: string) => `${program}: no project matches '${query}'`,
    noScreenshots: (slug: string) => `view: ${slug}: no screenshots`,
    /** `gero: name a program, see gero help`, the command after it. */
    geroName: "gero: name a program, see ",
    geroUse: "gero: use gero, gero run <program> or gero help",
    themeUse: "theme: use green, amber or white",
    langUse: "lang: use en or fr",
    crtUse: "crt: use on or off",
    /** `uptime` (unlisted), as procps writes it less the load average: `19:41:07 up 4 min, 1 user`; `since` is `4 min`, `1:05`, `2 days, 1:05`. */
    uptime: (time: string, since: string) => `${time} up ${since}, 1 user`,
    upDays: (count: number) => (count === 1 ? `${count} day` : `${count} days`),
  },
  {
    argDir: "dossier",
    argFile: "fichier",
    argProject: "projet",
    argName: "nom",
    argColor: "couleur",
    helpLs: "lister un dossier",
    helpCd: "changer de dossier",
    helpCat: "afficher un fichier",
    helpLess: "ouvrir un fichier",
    helpOpen: "montrer un projet",
    helpView: "visionneuse de captures",
    helpGero: "ouvrir le Labo",
    helpGeroRun: "exécuter un programme du Labo",
    helpGeroHelp: "lister les programmes",
    helpTree: "afficher ~/projects en arborescence",
    helpBrowse: "explorateur de fichiers à deux volets (q pour quitter)",
    helpTheme: "green, amber ou white",
    helpCrt: "effets du tube",
    helpLang: "la langue du site",
    welcome: (studio) => `${studio}. Tapez help pour les commandes, ou cliquez sur un nom.`,
    tryThese: "Essayez\u00a0: ",
    lastLogin: (date) => `Dernière connexion\u00a0: ${date} sur tty1`,
    commandNotFound: (name) => `jsh: ${name}\u00a0: commande introuvable`,
    noSuchFile: (program, target) => `${program}: ${target}\u00a0: Aucun fichier ou dossier de ce type`,
    lsNoSuchFile: (target) => `ls: impossible d'accéder à '${target}'\u00a0: Aucun fichier ou dossier de ce type`,
    isDirectory: (program, target) => `${program}: ${target}\u00a0: Est un dossier`,
    notDirectory: (program, target) => `${program}: ${target}\u00a0: N'est pas un dossier`,
    missingFile: (program) => `${program}: opérande de fichier manquant`,
    nameProject: (program) => `${program}: indiquez un projet, par exemple\u00a0: `,
    noProject: (program, query) => `${program}: aucun projet ne correspond à '${query}'`,
    noScreenshots: (slug) => `view: ${slug}\u00a0: aucune capture d'écran`,
    geroName: "gero: indiquez un programme, voir ",
    geroUse: "gero: utilisez gero, gero run <programme> ou gero help",
    themeUse: "theme: utilisez green, amber ou white",
    langUse: "lang: utilisez en ou fr",
    crtUse: "crt: utilisez on ou off",
    // procps prints uptime's line in English whatever the language (its words aren't marked for translation): this is ours.
    uptime: (time, since) => `${time} en marche depuis ${since}, 1 utilisateur`,
    // French counts 0 and 1 as singular.
    upDays: (count) => (count > 1 ? `${count} jours` : `${count} jour`),
  },
);

/** The synopses' column in `help`. */
const HELP_COLUMN = 18;

/** `help`'s lines: each command's synopsis (its placeholders in the language), padded to the column, and what it does. */
export function help(locale: Locale): string[] {
  const t = shellText[locale];
  const rows: [string, string][] = [
    [`ls [${t.argDir}]`, t.helpLs],
    [`cd [${t.argDir}]`, t.helpCd],
    [`cat <${t.argFile}>`, t.helpCat],
    [`less <${t.argFile}>`, t.helpLess],
    [`open <${t.argProject}>`, t.helpOpen],
    [`view <${t.argProject}>`, t.helpView],
    ["gero", t.helpGero],
    [`gero run <${t.argName}>`, t.helpGeroRun],
    ["gero help", t.helpGeroHelp],
    ["tree", t.helpTree],
    ["browse", t.helpBrowse],
    [`theme <${t.argColor}>`, t.helpTheme],
    ["crt on|off", t.helpCrt],
    ["lang [en|fr]", t.helpLang],
  ];
  return [...rows.map(([synopsis, what]) => synopsis.padEnd(HELP_COLUMN) + what), "clear  history  pwd  whoami  date  uname  echo  logout"];
}
