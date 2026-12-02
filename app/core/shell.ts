// The shell's command runner, ported from `mockups/phosphor-shell.html`. It is pure and synchronous: it takes a line and the
// session and returns typed output, the new session and the effects the host performs (settings, windows, full-screen
// views). It prints no README itself: the renderer fills a `readme` segment from `loadReadme(slug)`, and draws a `blocks` one.

import {
  absolutePath,
  findProject,
  homePath,
  nodeAt,
  resolve,
  sortedChildren,
  type FsDir,
  type FsNode,
  type FsText,
} from "./fs";
import { formatDate, formatLogin } from "../i18n/format";
import { isLocale, type Locale } from "../i18n/locale";
import type { Text } from "../i18n/text";
import { bootFacts, fsWalk, LABEL_WIDTH, walkText, type Machine } from "../os/boot/facts";
import { BUILD, type BuildFacts } from "./build";
import type { Block } from "./readme";
import { help, shellText } from "./shell-text";
import { OS_NAME, OS_VERSION } from "./site";
import { STUDIO_NAME } from "./studio";

/** A stretch of a line of output; the renderer makes `command` a button, `project` a link to the project's page. */
export type Segment =
  | { kind: "text"; text: string }
  | { kind: "dim"; text: string }
  /** A name that runs `command` when pressed. */
  | { kind: "command"; text: string; command: string }
  /** A project's name: a link to `/projects/<slug>` that runs `open <slug>`. */
  | { kind: "project"; text: string; slug: string }
  | { kind: "link"; text: string; href: string }
  /** The project's card (`docs/design.md`), alone on its line; its README row is `readmePath(project)`, which runs `less`. */
  | { kind: "card"; slug: string }
  /** The project's README, alone on its line, filled by the renderer. */
  | { kind: "readme"; slug: string }
  /** Text in the README subset (the studio Readme's rest), alone on its line, drawn as a README is. */
  | { kind: "blocks"; blocks: readonly Block[] };

/** One line of output; an empty line is `[]`. */
export type Line = readonly Segment[];

export const PHOSPHORS = ["green", "amber", "white"] as const;
export type Phosphor = (typeof PHOSPHORS)[number];

/**
 * What `less` and `more` page: a README by its slug, a text file's lines, or the studio's Readme, whose lines end with its rest
 * (a `blocks` line) and which the desktop's Terminal opens in its window instead.
 */
export type PageSource = { kind: "readme"; slug: string } | { kind: "lines"; lines: readonly Line[] } | { kind: "studio"; lines: readonly Line[] };

/**
 * What the host does, in order. `clear` empties the log before this line's output is printed (the echo of the line
 * included). `openProject` comes with the card already printed. `page`, `view`, `gero`, `sectors`, `bitmap`, `browse` and `logout` end
 * the line: what follows them after a `&&` is not run.
 */
export type Effect =
  | { kind: "openProject"; slug: string }
  | { kind: "viewProject"; slug: string }
  | { kind: "page"; command: "less" | "more"; path: string; source: PageSource }
  | { kind: "theme"; phosphor: Phosphor }
  | { kind: "crt"; on: boolean }
  | { kind: "browse" }
  /** `gero`: the host opens the Lab, on `program` and running it when `run`; `help` lists the programs. The host knows the programs, so it also answers a name it has none of. */
  | { kind: "gero"; action: "open" | "run" | "help"; program?: string }
  /** `sectors` and `bitmap` (unlisted): the host opens the game or Bitmap, or says it has none. */
  | { kind: "sectors" }
  | { kind: "bitmap" }
  /** `lang fr`: the host switches the site's language (app/i18n/locale.ts `setLocale`). */
  | { kind: "lang"; locale: Locale }
  | { kind: "clear" }
  | { kind: "logout" };

export interface Session {
  cwd: readonly string[];
  history: readonly string[];
}

export interface Result {
  lines: Line[];
  effects: Effect[];
  session: Session;
}

export const newSession = (): Session => ({ cwd: [], history: [] });

/** `guest@jellycat:~/projects$ `, what the host prints before a line it echoes. */
export const prompt = (cwd: readonly string[]) => `guest@jellycat:${homePath(cwd)}$ `;

/** The first line of a login: `Jelly-OS 1.0 tty1`. */
export const banner = () => `${OS_NAME} ${OS_VERSION} tty1`;

const text = (value: string): Segment => ({ kind: "text", text: value });
const command = (value: string, run: string): Segment => ({ kind: "command", text: value, command: run });
const plain = (value: string): Line => [text(value)];

/** `Last login: Fri Nov 20 2026 02:55 on tty1` and the blank line after it, as a login prints them. */
export function lastLogin(now: Date, locale: Locale): Line[] {
  return [plain(shellText[locale].lastLogin(formatLogin(now, locale))), []];
}

/** The two lines after a login or a page load. */
export function welcome(locale: Locale): Line[] {
  const t = shellText[locale];
  return [
    plain(t.welcome(STUDIO_NAME)),
    [text(t.tryThese), command("ls", "ls"), text("  "), command("tree", "tree"), text("  "), command("open hundo", "open hundo"), text("  "), command("browse", "browse")],
    [],
  ];
}

/** A text file's lines as output: a link is a `link` segment, the rest text; a file's rest follows after a blank line. */
function fileLines(file: FsText): Line[] {
  const lines = file.content.map((line) => line.map((span): Segment => (typeof span === "string" ? text(span) : { kind: "link", text: span.text, href: span.href })));
  return file.rest ? [...lines, [], [{ kind: "blocks", blocks: file.rest }]] : lines;
}

/** What a file's name runs: a README (a project's, or the studio's) is paged, any other file printed. */
const reads = (node: FsNode) => (node.kind === "readme" || (node.kind === "file" && node.rest) ? "less" : "cat");

interface Env {
  now: Date;
  /** The site's language: the commands print in it, and `lang` names it. */
  locale: Locale;
  /** What the browser says of the visitor's machine, read when the line is typed (`dmesg`); without it, only the clock is known. */
  machine?: Omit<Machine, "now">;
  /** When the desktop started in this tab, its first start or its last Restart (`uptime`); without it, now. */
  started?: Date;
  /** The build's commit and time (`uname -v`); the bundle's own (app/core/build.ts) without it. */
  build?: Pick<BuildFacts, "commit" | "time">;
}

interface Out {
  /** The language the commands print in, and its words. */
  locale: Locale;
  t: Text<(typeof shellText)["en"]>;
  lines: Line[];
  effects: Effect[];
  cwd: readonly string[];
  history: readonly string[];
  /** The line ends here: a full-screen view or the logout took over, or the language changed (the log is drawn again in it). */
  stop?: boolean;
}

type Handler = (args: string[], out: Out, env: Env) => void;

const say = (out: Out, ...lines: Line[]) => out.lines.push(...lines);

/**
 * `dmesg`: the boot's log, which the boot itself keeps from screen readers: the banner, then each label (dim) and its value, from the
 * boot's own facts (app/os/boot/facts.ts, plain functions the boot and the shell share).
 */
function dmesg(env: Env, locale: Locale): Line[] {
  const walk = fsWalk();
  const facts = bootFacts({ ...env.machine, now: env.now }, locale);
  return [plain(banner()), ...facts.map(({ label, value }): Line => [{ kind: "dim", text: label.padEnd(LABEL_WIDTH) }, text(value ?? walkText(walk[walk.length - 1], locale))])];
}

const two = (value: number) => String(value).padStart(2, "0");

/**
 * `uptime`, as procps writes it, less the load average a browser doesn't give: the time now, then how long since `started` in whole
 * minutes (`4 min`, `1:05`, `2 days, 1:05`), then the one user.
 */
function uptime(now: Date, started: Date, t: Out["t"]): string {
  const minutes = Math.max(0, Math.floor((now.getTime() - started.getTime()) / 60_000));
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor(minutes / 60) % 24;
  const since = [...(days ? [t.upDays(days)] : []), hours ? `${hours}:${two(minutes % 60)}` : `${minutes % 60} min`].join(", ");
  return t.uptime(`${two(now.getHours())}:${two(now.getMinutes())}:${two(now.getSeconds())}`, since);
}

/** `a`, `a/b`: how `ls` joins a name to the directory it was asked about. */
const joinTo = (target: string, name: string) => (target === "." ? name : target.replace(/\/$/, "") + "/" + name);

/** An entry as `ls` shows it. */
function entry(node: FsNode, target: string): Segment {
  if (node.kind === "dir") {
    return node.project
      ? { kind: "project", text: node.name + "/", slug: node.project.slug }
      : command(node.name + "/", `cd ${joinTo(target, node.name)} && ls`);
  }
  return command(node.name, `${reads(node)} ${joinTo(target, node.name)}`);
}

function view(args: string[], out: Out, name: "open" | "view") {
  const query = args.join(" ").toLowerCase();
  if (!query) {
    say(out, [text(out.t.nameProject(name)), command(`${name} hundo`, `${name} hundo`)]);
    return undefined;
  }
  const project = findProject(query);
  if (!project) say(out, plain(out.t.noProject(name, query)));
  return project;
}

function page(name: "less" | "more"): Handler {
  return (args, out) => {
    const target = args[0];
    if (!target) return say(out, plain(out.t.missingFile(name)));
    const path = resolve(out.cwd, target);
    const node = nodeAt(path, out.locale);
    if (!node) return say(out, plain(out.t.noSuchFile(name, target)));
    if (node.kind === "dir") return say(out, plain(out.t.isDirectory(name, target)));
    const source: PageSource =
      node.kind === "readme" ? { kind: "readme", slug: node.project.slug } : { kind: node.rest ? "studio" : "lines", lines: fileLines(node) };
    out.effects.push({ kind: "page", command: name, path: homePath(path), source });
    out.stop = true;
  };
}

const COMMANDS: Record<string, Handler> = {
  help: (_args, out) => say(out, ...help(out.locale).map(plain)),
  ls: (args, out) => {
    const target = args.find((arg) => !arg.startsWith("-")) ?? ".";
    const node = nodeAt(resolve(out.cwd, target), out.locale);
    if (!node) return say(out, plain(out.t.lsNoSuchFile(target)));
    if (node.kind !== "dir") return say(out, [command(target, `${reads(node)} ${target}`)]);
    const names = sortedChildren(node).flatMap((child, index): Segment[] => (index ? [text("  "), entry(child, target)] : [entry(child, target)]));
    say(out, names);
  },
  cd: (args, out) => {
    const target = args[0] ?? "~";
    const path = resolve(out.cwd, target);
    const node = nodeAt(path, out.locale);
    if (!node) return say(out, plain(out.t.noSuchFile("cd", target)));
    if (node.kind !== "dir") return say(out, plain(out.t.notDirectory("cd", target)));
    out.cwd = path;
  },
  pwd: (_args, out) => say(out, plain(absolutePath(out.cwd))),
  cat: (args, out) => {
    if (!args[0]) return say(out, plain(out.t.missingFile("cat")));
    for (const target of args) {
      const node = nodeAt(resolve(out.cwd, target), out.locale);
      if (!node) say(out, plain(out.t.noSuchFile("cat", target)));
      else if (node.kind === "dir") say(out, plain(out.t.isDirectory("cat", target)));
      else if (node.kind === "readme") say(out, [{ kind: "readme", slug: node.project.slug }]);
      else say(out, ...fileLines(node));
    }
  },
  less: page("less"),
  more: page("more"),
  open: (args, out) => {
    const project = view(args, out, "open");
    if (!project) return;
    say(out, [{ kind: "card", slug: project.slug }]);
    out.effects.push({ kind: "openProject", slug: project.slug });
  },
  view: (args, out) => {
    const project = view(args, out, "view");
    if (!project) return;
    if (!project.screenshots.length) return say(out, plain(out.t.noScreenshots(project.slug)));
    out.effects.push({ kind: "viewProject", slug: project.slug });
    out.stop = true;
  },
  gero: (args, out) => {
    const [sub, name, ...rest] = args;
    if (!sub) out.effects.push({ kind: "gero", action: "open" });
    else if (sub === "help" && !name) out.effects.push({ kind: "gero", action: "help" });
    else if (sub === "run" && name && !rest.length) out.effects.push({ kind: "gero", action: "run", program: name });
    else if (sub === "run" && !name) return say(out, [text(out.t.geroName), command("gero help", "gero help")]);
    else return say(out, plain(out.t.geroUse));
    out.stop = true;
  },
  // Unlisted: the game's and Bitmap's door in the Terminal (Bitmap has no desktop icon). Their words, and the window, are the host's,
  // printed after the line's own, so the line ends here, as `gero`'s does.
  sectors: (_args, out) => {
    out.effects.push({ kind: "sectors" });
    out.stop = true;
  },
  bitmap: (_args, out) => {
    out.effects.push({ kind: "bitmap" });
    out.stop = true;
  },
  tree: (_args, out) => {
    const projects = nodeAt(["projects"], out.locale) as FsDir;
    say(out, plain("~/projects"));
    const folders = sortedChildren(projects) as FsDir[];
    folders.forEach((folder, index) => {
      const last = index === folders.length - 1;
      say(out, [text(last ? "`-- " : "|-- "), command(folder.name, `cd ~/projects/${folder.name} && ls`)]);
      const items = sortedChildren(folder) as FsDir[];
      items.forEach((item, at) => {
        const guide = (last ? "    " : "|   ") + (at === items.length - 1 ? "`-- " : "|-- ");
        say(out, [text(guide), { kind: "project", text: item.name, slug: item.project!.slug }]);
      });
    });
  },
  browse: (_args, out) => {
    out.effects.push({ kind: "browse" });
    out.stop = true;
  },
  theme: (args, out) => {
    const phosphor = PHOSPHORS.find((name) => name === args[0]);
    if (!phosphor) return say(out, plain(out.t.themeUse));
    out.effects.push({ kind: "theme", phosphor });
  },
  lang: (args, out) => {
    if (args.length === 0) return say(out, plain(out.locale));
    if (!isLocale(args[0])) return say(out, plain(out.t.langUse));
    out.effects.push({ kind: "lang", locale: args[0] });
    // A switch draws the log again in the new language: a command after it would print in the old one and be wiped, or page the old
    // language's file on a page now in the new. Asking for the language already shown changes nothing, and the line goes on.
    if (args[0] !== out.locale) out.stop = true;
  },
  crt: (args, out) => {
    if (args[0] !== "on" && args[0] !== "off") return say(out, plain(out.t.crtUse));
    out.effects.push({ kind: "crt", on: args[0] === "on" });
  },
  clear: (_args, out) => {
    out.lines = [];
    out.effects.push({ kind: "clear" });
  },
  history: (_args, out) => say(out, ...out.history.map((entry, index) => plain(String(index + 1).padStart(4) + "  " + entry))),
  whoami: (_args, out) => say(out, plain("guest")),
  date: (_args, out, env) => say(out, plain(formatDate(env.now, out.locale))),
  // Unlisted, with `uptime` and `uname -v`: the boot's log, readable.
  dmesg: (_args, out, env) => say(out, ...dmesg(env, out.locale)),
  uname: (args, out, env) => {
    if (args.includes("-a")) return say(out, plain(`${OS_NAME} ${OS_VERSION} jellycat tty1`));
    if (!args.includes("-v")) return say(out, plain(OS_NAME));
    // The build: its commit and its time, in `date`'s format.
    const { commit, time } = env.build ?? BUILD;
    say(out, plain(`${commit} ${time ? formatDate(new Date(time), out.locale) : "-"}`));
  },
  uptime: (_args, out, env) => say(out, plain(uptime(env.now, env.started ?? env.now, out.t))),
  echo: (args, out) => say(out, args.length ? plain(args.join(" ")) : []),
  logout: (_args, out) => {
    out.effects.push({ kind: "logout" });
    out.stop = true;
  },
  exit: (args, out, env) => COMMANDS.logout(args, out, env),
};

/** The commands, in the order Tab lists them. */
export const COMMAND_NAMES: readonly string[] = Object.keys(COMMANDS);

/**
 * Runs one line: `&&` separates commands, each split on whitespace, and the line is added to the history unless it is
 * blank. An unknown command is `jsh: <name>: command not found` and the rest still runs. `env.now` is the clock `date`
 * reads, `env.locale` the language the commands print in.
 */
export function run(line: string, session: Session, env: Env): Result {
  const trimmed = line.trim();
  const { locale } = env;
  const out: Out = {
    locale,
    t: shellText[locale],
    lines: [],
    effects: [],
    cwd: session.cwd,
    history: trimmed ? [...session.history, trimmed] : session.history,
  };
  for (const part of trimmed.split("&&")) {
    const [name, ...args] = part.trim().split(/\s+/);
    if (!name) continue;
    if (!Object.hasOwn(COMMANDS, name)) {
      say(out, plain(out.t.commandNotFound(name)));
      continue;
    }
    COMMANDS[name](args, out, env);
    if (out.stop) break;
  }
  return { lines: out.lines, effects: out.effects, session: { cwd: out.cwd, history: out.history } };
}
