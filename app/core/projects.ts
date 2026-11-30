// The projects on the site. Every fact comes from the project's own README (Link may come from its GitHub homepage
// field, or for Hundo from the user's word, docs/phase-1.md); an unknown fact is "-". The file system, the shell, the
// desktop and the pages are all built from this list. Each fact is written in English; a project's prose in French is its `fr`
// (docs/i18n-plan.md), a translation of the English and nothing more, and `projectIn` gives a project in a language.

import { folderName, kindName, type Kind } from "../i18n/common";
import type { Locale } from "../i18n/locale";

/** The folders under `projects/`, in the order the OS lists them. */
export const FOLDERS = ["web", "addons", "engines", "tools"] as const;

export type Folder = (typeof FOLDERS)[number];

/** A folder's name as the desktop and `browse` show it, in English (`folderName` in app/i18n/common.ts has both languages). */
export const FOLDER_NAMES: Record<Folder, string> = { web: folderName("web", "en"), addons: folderName("addons", "en"), engines: folderName("engines", "en"), tools: folderName("tools", "en") };

export interface Screenshot {
  /** The picture's path from the site's root, without extension: `<src>.avif` and `<src>.webp` both exist. */
  src: string;
  /** The screen it was taken on. */
  size: "desktop" | "phone";
  /** What the picture shows. */
  alt: string;
  width: number;
  height: number;
  /** The alt in French. */
  fr: { alt: string };
}

export interface Project {
  /** The project's address (`/projects/<slug>`), its directory's name (`projects/<folder>/<slug>/`) and its README's file name (`app/content/readme/<slug>.md`). */
  slug: string;
  name: string;
  folder: Folder;
  /** What it is, in a word or two: "Web app", "WoW addon" (its French is app/i18n/common.ts's `kindName`). */
  kind: Kind;
  description: string;
  /** What it is built with, comma-separated. */
  stack: string;
  /** The project's own site, or "-". */
  link: string;
  /** Its public repository, or "-". */
  source: string;
  screenshots: readonly Screenshot[];
  /** Its prose in French. */
  fr: { description: string };
}

/** A picture as a language shows it: its alt in that language. */
export type ScreenshotView = Omit<Screenshot, "fr">;

/** A project as a language shows it: its kind, description and pictures' alts in that language, the rest as it is. */
export type ProjectView = Omit<Project, "kind" | "fr" | "screenshots"> & { kind: string; screenshots: readonly ScreenshotView[] };

/** The project in a language. */
export function projectIn(project: Project, locale: Locale): ProjectView {
  const { fr, kind, screenshots, ...rest } = project;
  const french = locale === "fr";
  return {
    ...rest,
    kind: kindName(kind, locale),
    description: french ? fr.description : project.description,
    screenshots: screenshots.map(({ fr: shotFr, ...shot }) => ({ ...shot, alt: french ? shotFr.alt : shot.alt })),
  };
}

const github = (repo: string) => `https://github.com/salty-max/${repo}`;

export const PROJECTS: readonly Project[] = [
  {
    slug: "hundo",
    name: "Hundo",
    folder: "web",
    kind: "Web app",
    description:
      "Spoiler-aware, installable completion guides for single-player games: one app per game, all built on one shared core.",
    fr: {
      description: "Des guides de complétion installables pour les jeux solo, attentifs aux spoilers\u00a0: une application par jeu, toutes construites sur un socle commun.",
    },
    stack: "React 19, Vite, Vercel, Upstash Redis",
    // The user's word: "I'll deploy hundo.quest". It answers DEPLOYMENT_NOT_FOUND until then; F2 checks it serves
    // (docs/phase-1.md, Still open).
    link: "https://hundo.quest",
    source: github("hundo"),
    screenshots: [
      {
        src: "/screenshots/hundo/koholint-desktop",
        size: "desktop",
        alt: "Koholint, the Link's Awakening guide: Tail Cave, chapter 1, the rest hidden",
        fr: { alt: "Koholint, le guide de Link's Awakening\u00a0: Tail Cave, chapitre 1, le reste masqué" },
        width: 1440,
        height: 900,
      },
      {
        src: "/screenshots/hundo/lordran-desktop",
        size: "desktop",
        alt: "Lordran, the Dark Souls Remastered guide: chapter 1, with what to do next",
        fr: { alt: "Lordran, le guide de Dark Souls Remastered\u00a0: chapitre 1, avec ce qu'il faut faire ensuite" },
        width: 1440,
        height: 900,
      },
      {
        src: "/screenshots/hundo/koholint-phone",
        size: "phone",
        alt: "Koholint on a phone: chapter 1, Tail Cave, and the next three things to get",
        fr: { alt: "Koholint sur un téléphone\u00a0: chapitre 1, Tail Cave, et les trois prochaines choses à obtenir" },
        width: 780,
        height: 1688,
      },
    ],
  },
  {
    slug: "farseer",
    name: "Farseer",
    folder: "web",
    kind: "Web app",
    description:
      "Every World of Warcraft blue post from the US and EU forums in one installable app, with filters and push notifications.",
    fr: {
      description: "Tous les messages bleus de World of Warcraft des forums américains et européens dans une seule application installable, avec des filtres et des notifications push.",
    },
    stack: "React 19, Vite, Tailwind 4, Hono, Postgres",
    link: "https://farseer-mu.vercel.app",
    source: github("farseer"),
    screenshots: [
      {
        src: "/screenshots/farseer/feed-desktop",
        size: "desktop",
        alt: "The feed of blue posts, under a search box and filters by game, kind and region",
        fr: { alt: "Le fil des messages bleus, sous un champ de recherche et des filtres par jeu, type et région" },
        width: 1440,
        height: 900,
      },
      {
        src: "/screenshots/farseer/post-desktop",
        size: "desktop",
        alt: "A Blizzard news post opened, with its picture and buttons to share or save it",
        fr: { alt: "Une actualité de Blizzard ouverte, avec son image et des boutons pour la partager ou l'enregistrer" },
        width: 1440,
        height: 900,
      },
      {
        src: "/screenshots/farseer/feed-phone",
        size: "phone",
        alt: "The feed on a phone: the game tabs, the filters and the newest blue posts",
        fr: { alt: "Le fil sur un téléphone\u00a0: les onglets des jeux, les filtres et les messages bleus les plus récents" },
        width: 780,
        height: 1688,
      },
    ],
  },
  {
    slug: "lucarne",
    name: "Lucarne",
    folder: "web",
    kind: "Web app",
    description:
      "The schedule of football fixtures and the French TV channel showing each one, from Ligue 1 to the World Cup, with live scores and push alerts, in a revival of broadcast teletext.",
    fr: {
      description: "Le calendrier des matchs de football et la chaîne de télé française qui diffuse chacun, de la Ligue 1 à la Coupe du monde, avec les scores en direct et des alertes push, dans une interface qui fait revivre le télétexte.",
    },
    stack: "React 19, Vite, Tailwind 4, Hono, Bun, Postgres",
    link: "https://lucarne.fr",
    source: github("lucarne"),
    screenshots: [],
  },
  {
    slug: "wow-locker",
    name: "WoWLocker",
    folder: "web",
    kind: "Web app",
    description:
      "Your World of Warcraft Classic characters on your phone: gear and talents, what changed during a session, bags and mail, a Hardcore character's deaths and close calls. An installable web app with an addon, in an interface based on the game.",
    fr: {
      description: "Vos personnages de World of Warcraft Classic sur votre téléphone\u00a0: équipement et talents, ce qui a changé pendant une session, sacs et courrier, les morts et frôlements de mort d'un personnage Hardcore. Une application web installable avec un addon, dans une interface inspirée du jeu.",
    },
    stack: "React 19, Vite, Tailwind 4, Hono, Postgres, Lua",
    link: "https://wow-locker.app",
    source: github("wow-locker"),
    screenshots: [],
  },
  {
    slug: "ravenpost",
    name: "Ravenpost",
    folder: "addons",
    kind: "Desktop app",
    description:
      "A small app for macOS and Windows, the addons' companion. A few seconds after you log out or reload, it carries what they saved: journals to Hearthtale's site, characters to WoWLocker's, and what you choose to share to the addons' database.",
    fr: {
      description: "Une petite application pour macOS et Windows, compagnon des addons. Quelques secondes après une déconnexion ou un rechargement, elle porte ce qu'ils ont enregistré\u00a0: les journaux au site de Hearthtale, les personnages à celui de WoWLocker, et à la base de données des addons, ce que vous choisissez de partager.",
    },
    stack: "Go, Wails, React",
    link: "https://ravenpost-site.vercel.app",
    source: github("ravenpost"),
    screenshots: [],
  },
  {
    slug: "hearthtale",
    name: "Hearthtale",
    folder: "addons",
    kind: "WoW addon",
    description:
      "Keeps a journal for your World of Warcraft character as you play. Quests, close calls, new places and the people you travel with become entries in your character's voice, to read in game or on hearthtale.app.",
    fr: {
      description: "Tient le journal de votre personnage de World of Warcraft pendant que vous jouez. Les quêtes, les morts frôlées, les nouveaux lieux et les gens avec qui vous voyagez deviennent des entrées écrites de la voix de votre personnage, à lire en jeu ou sur hearthtale.app.",
    },
    stack: "Lua, React, Vite, Tailwind, Hono, Postgres",
    link: "https://hearthtale.app",
    source: github("hearthtale"),
    screenshots: [
      {
        src: "/screenshots/hearthtale/journal-desktop",
        size: "desktop",
        alt: "A journal page the addon wrote for Brannok, a test dwarf hunter",
        fr: { alt: "Une page de journal que l'addon a écrite pour Brannok, un personnage de test, nain et chasseur" },
        width: 1440,
        height: 900,
      },
      {
        src: "/screenshots/hearthtale/epitaph-desktop",
        size: "desktop",
        alt: "The epitaph the addon wrote for Pippa, a test gnome mage who died on Hardcore",
        fr: { alt: "L'épitaphe que l'addon a écrite pour Pippa, un personnage de test, gnome et mage, mort en mode Extrême" },
        width: 1440,
        height: 900,
      },
      {
        src: "/screenshots/hearthtale/journal-phone",
        size: "phone",
        alt: "Brannok's journal page on a phone, below the six sample pages to choose from",
        fr: { alt: "La page de journal de Brannok sur un téléphone, sous les six pages d'exemple au choix" },
        width: 780,
        height: 1688,
      },
    ],
  },
  {
    slug: "lorekeepers-codex",
    name: "Lorekeeper's Codex",
    folder: "addons",
    kind: "WoW addon",
    description:
      "A book of Azeroth's lore that fills in as you explore: a place, a person, a creature or a quest can reveal a page about the history behind it, each page an original text.",
    fr: {
      description: "Un livre de l'histoire d'Azeroth qui se remplit à mesure que vous explorez\u00a0: un lieu, une personne, une créature ou une quête peut révéler une page sur son passé, et chaque page est un texte original.",
    },
    stack: "Lua",
    link: "-",
    source: github("lorekeepers-codex"),
    screenshots: [],
  },
  {
    slug: "mealbook",
    name: "Mealbook",
    folder: "addons",
    kind: "WoW addon",
    description:
      "A chef's cookbook that fills in as you learn to cook, and the road from your cooking skill to 300: the surest recipe at each step, where to learn it, and what to buy or gather.",
    fr: {
      description: "Un livre de cuisine de chef qui se remplit à mesure que vous apprenez à cuisiner, et la route de votre compétence en cuisine jusqu'à 300\u00a0: la recette la plus sûre à chaque étape, où l'apprendre, et ce qu'il faut acheter ou récolter.",
    },
    stack: "Lua",
    link: "-",
    source: github("mealbook"),
    screenshots: [],
  },
  {
    slug: "second-wind",
    name: "Second Wind",
    folder: "addons",
    kind: "WoW addon",
    description:
      "A debrief after a close call or a death in World of Warcraft: the hits that hurt most, how your health fell, and which potions or abilities were ready but went unused.",
    fr: {
      description: "Un bilan après une mort frôlée ou une mort dans World of Warcraft\u00a0: les coups qui ont fait le plus mal, la chute de votre santé, et les potions ou techniques qui étaient prêtes mais sont restées inutilisées.",
    },
    stack: "Lua",
    link: "-",
    source: github("second-wind"),
    screenshots: [],
  },
  {
    slug: "keyring",
    name: "Keyring",
    folder: "addons",
    kind: "WoW addon",
    description: "Gathers your addons' minimap buttons into a drawer, leaving one key on the minimap.",
    fr: {
      description: "Rassemble les boutons de minicarte de vos addons dans un tiroir, et ne laisse qu'une clé sur la minicarte.",
    },
    stack: "Lua",
    link: "-",
    source: github("keyring"),
    screenshots: [],
  },
  {
    slug: "goodwill",
    name: "Goodwill",
    folder: "addons",
    kind: "WoW addon",
    description:
      "Every faction's road to Exalted from where you stand, and a chapter of its story at each standing you reach.",
    fr: {
      description: "La route de chaque faction jusqu'à Exalté depuis là où vous en êtes, et un chapitre de son histoire à chaque rang atteint.",
    },
    stack: "Lua",
    link: "-",
    source: github("goodwill"),
    screenshots: [],
  },
  {
    slug: "palaver",
    name: "Palaver",
    folder: "addons",
    kind: "WoW addon",
    description: "Quests and conversations with NPCs in a panel beside them, read and answered from the keyboard.",
    fr: {
      description: "Les quêtes et les conversations avec les PNJ dans un panneau à leurs côtés, que l'on lit et auxquelles on répond au clavier.",
    },
    stack: "Lua",
    link: "-",
    source: github("palaver"),
    screenshots: [],
  },
  {
    slug: "primer",
    name: "Primer",
    folder: "addons",
    kind: "WoW addon",
    description:
      "A class guide to read out of combat: the opening and the order to press your spells in for your level and build, and the next talent points to take, each with its reason.",
    fr: {
      description: "Un guide de classe à lire hors combat\u00a0: l'ouverture et l'ordre dans lequel lancer vos sorts selon votre niveau et votre build, et les prochains points de talent à prendre, chacun expliqué.",
    },
    stack: "Lua",
    link: "-",
    source: github("primer"),
    screenshots: [],
  },
  {
    slug: "yonder",
    name: "Yonder",
    folder: "addons",
    kind: "WoW addon",
    description:
      "Riddles to solve, rare creatures to hunt and a record of what you find along the way, with notes from an Explorers' League naturalist.",
    fr: {
      description: "Des énigmes à résoudre, des créatures rares à chasser et un relevé de ce que vous trouvez en chemin, avec les notes d'un naturaliste de la Ligue des explorateurs.",
    },
    stack: "Lua",
    link: "-",
    source: github("yonder"),
    screenshots: [],
  },
  {
    slug: "yours-truly",
    name: "Yours Truly",
    folder: "addons",
    kind: "WoW addon",
    description:
      "Letters from the people you helped: finish a quest chain that changed someone's life, and they write to you. The letter waits at the next mailbox you open.",
    fr: {
      description: "Des lettres des gens que vous avez aidés\u00a0: achevez une suite de quêtes qui a changé la vie de quelqu'un, et cette personne vous écrit. La lettre vous attend à la prochaine boîte aux lettres que vous ouvrez.",
    },
    stack: "Lua",
    link: "-",
    source: github("yours-truly"),
    screenshots: [],
  },
  {
    slug: "gero",
    name: "Gero",
    folder: "engines",
    kind: "Virtual machine",
    description:
      "A 16-bit virtual machine, assembler, disassembler and Lua-style language compiler, all in pure Zig. Gero Lab, its playground in the browser, runs it as WebAssembly.",
    fr: {
      description: "Une machine virtuelle 16 bits, un assembleur, un désassembleur et le compilateur d'un langage dans le style de Lua, le tout en Zig pur. Gero Lab, son bac à sable dans le navigateur, l'exécute en WebAssembly.",
    },
    stack: "Zig, WebAssembly",
    link: "https://gero-lab.vercel.app",
    source: github("gero"),
    screenshots: [
      {
        src: "/screenshots/gero/editor-desktop",
        size: "desktop",
        alt: "Gero Lab's editor on the fizzbuzz sample, in Gero, stopped at line 13",
        fr: { alt: "L'éditeur de Gero Lab sur l'exemple fizzbuzz, en Gero, arrêté à la ligne 13" },
        width: 1440,
        height: 900,
      },
      {
        src: "/screenshots/gero/cockpit-desktop",
        size: "desktop",
        alt: "Gero Lab stepping through fizzbuzz: stack, disassembly, registers and log",
        fr: { alt: "Gero Lab qui exécute fizzbuzz pas à pas\u00a0: pile, désassemblage, registres et journal" },
        width: 1440,
        height: 900,
      },
    ],
  },
  {
    slug: "addon-kit",
    name: "addon-kit",
    folder: "tools",
    kind: "Lua kit",
    description:
      "The Lua code shared by most of the addons here, a copy in each: the books' windows and look, events, settings, achievements, the minimap button and the translations. Its scripts package, test and release them.",
    fr: {
      description: "Le code Lua que partagent la plupart des addons présentés ici, une copie dans chacun\u00a0: les fenêtres et l'apparence des livres, les événements, les réglages, les hauts faits, le bouton de minicarte et les traductions. Ses scripts les empaquettent, les testent et les publient.",
    },
    stack: "Lua, TypeScript, Bun",
    link: "-",
    source: github("addon-kit"),
    screenshots: [],
  },
  {
    slug: "wow-data",
    name: "wow-data",
    folder: "tools",
    kind: "Game data",
    description:
      "The World of Warcraft game data the addons are built from: the game client's tables, QuestieDB and the Classic database, pinned in one place, downloaded once and built into one SQLite database per game, with an explorer in the browser.",
    fr: {
      description: "Les données de jeu de World of Warcraft à partir desquelles les addons sont construits\u00a0: les tables du client du jeu, QuestieDB et la base de données Classic, épinglées en un seul endroit, téléchargées une fois et assemblées en une base SQLite par jeu, avec un explorateur dans le navigateur.",
    },
    stack: "TypeScript, Bun, SQLite, React",
    link: "-",
    source: github("wow-data"),
    screenshots: [],
  },
  {
    slug: "harness",
    name: "harness",
    folder: "tools",
    kind: "Dev tool",
    description:
      "A small harness for working with Claude Code sessions on a project: a task board, a quiet runner for checks, a review packet and verdict before each commit, and git hooks that refuse to push an unchecked or unreviewed tree.",
    fr: {
      description: "Un petit harnais pour travailler avec des sessions Claude Code sur un projet\u00a0: un tableau des tâches, un lanceur discret pour les vérifications, un dossier de revue et un verdict avant chaque commit, et des hooks git qui refusent de pousser un arbre non vérifié ou non relu.",
    },
    stack: "TypeScript, Bun",
    link: "-",
    source: github("harness"),
    screenshots: [],
  },
];

/** The project with this slug, if there is one. */
export function projectBySlug(slug: string): Project | undefined {
  return PROJECTS.find((project) => project.slug === slug);
}

/**
 * A project's README, as the card, `ls` and the phone's pane show it: `~/projects/<folder>/<slug>/README`. Here and not in fs.ts,
 * whose tree holds every text file (the mentions légales' included), so the phone's project page doesn't load the tree to name it.
 */
export const readmePath = (project: Project) => `~/projects/${project.folder}/${project.slug}/README`;
