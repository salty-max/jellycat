import { BUILD } from "./build";
import { COMMAND_NAMES, banner, lastLogin, newSession, prompt, run, welcome, type Line, type Session } from "./shell";
import { OS_NAME, OS_VERSION } from "./site";
import { PROJECTS } from "./projects";
import { STUDIO_REST } from "./studio-readme";

const NOW = new Date(2026, 10, 20, 2, 55, 0);
const go = (line: string, session: Session = newSession()) => run(line, session, { now: NOW, locale: "en" });
const words = (lines: readonly Line[]) => lines.map((l) => l.map((s) => ("text" in s ? s.text : s.kind)).join(""));
const at = (...cwd: string[]): Session => ({ cwd, history: [] });

test("the commands, in the order Tab lists them", () => {
  expect(COMMAND_NAMES).toEqual([
    "help", "ls", "cd", "pwd", "cat", "less", "more", "open", "view", "gero", "sectors", "bitmap", "tree", "browse", "theme", "lang", "crt", "clear",
    "history", "whoami", "date", "dmesg", "uname", "uptime", "echo", "logout", "exit",
  ]);
});

test("the prompt, the banner and the welcome", () => {
  expect(prompt([])).toBe("guest@jellycat:~$ ");
  expect(prompt(["projects", "web"])).toBe("guest@jellycat:~/projects/web$ ");
  expect(banner()).toBe(`${OS_NAME} ${OS_VERSION} tty1`);
  expect(words(welcome("en"))).toEqual(["Jellycat Studio. Type help for the commands, or click a name.", "Try: ls  tree  open hundo  browse", ""]);
});

test("a blank line prints nothing and is not kept", () => {
  const r = go("   ");
  expect(r.lines).toEqual([]);
  expect(r.effects).toEqual([]);
  expect(r.session.history).toEqual([]);
});

test("an unknown command, and the rest of the line still runs", () => {
  expect(words(go("nope").lines)).toEqual(["jsh: nope: command not found"]);
  expect(words(go("nope && whoami").lines)).toEqual(["jsh: nope: command not found", "guest"]);
  expect(words(go("constructor").lines)).toEqual(["jsh: constructor: command not found"]);
  expect(words(go("geroo").lines)).toEqual(["jsh: geroo: command not found"]);
});

test("help lists the commands, view included", () => {
  const out = words(go("help").lines);
  expect(out).toContain("less <file>       open a file");
  expect(out).toContain("view <project>    screenshot viewer");
  expect(out).toContain("gero run <name>   run a Lab program");
  expect(out.at(-1)).toBe("clear  history  pwd  whoami  date  uname  echo  logout");
});

test("ls lists directories first, project names as links", () => {
  expect(words(go("ls").lines)).toEqual(["projects/  contact.txt  legal-notice.txt  README"]);
  const home = go("ls").lines[0];
  expect(home.map((s) => ("text" in s ? s.text : ""))).toEqual(["projects/", "  ", "contact.txt", "  ", "legal-notice.txt", "  ", "README"]);
  expect(home[0]).toEqual({ kind: "command", text: "projects/", command: "cd projects && ls" });
  // The studio's Readme is paged, as a project's README is; contact.txt is printed.
  expect(home[2]).toEqual({ kind: "command", text: "contact.txt", command: "cat contact.txt" });
  expect(home[6]).toEqual({ kind: "command", text: "README", command: "less README" });
  const web = go("ls projects/web").lines[0];
  expect(web[0]).toEqual({ kind: "project", text: "farseer/", slug: "farseer" });
  const hundo = go("ls projects/web/hundo").lines[0];
  expect(hundo).toEqual([{ kind: "command", text: "README", command: "less projects/web/hundo/README" }]);
});

test("ls joins names to the directory as typed", () => {
  expect(go("ls projects/").lines[0][0]).toEqual({ kind: "command", text: "addons/", command: "cd projects/addons && ls" });
  expect(go("ls ~").lines[0][0]).toEqual({ kind: "command", text: "projects/", command: "cd ~/projects && ls" });
  expect(go("ls -l projects").lines[0][0]).toEqual({ kind: "command", text: "addons/", command: "cd projects/addons && ls" });
});

test("ls of a file prints its name as a button, of nothing an error", () => {
  expect(go("ls README").lines).toEqual([[{ kind: "command", text: "README", command: "less README" }]]);
  expect(go("ls contact.txt").lines).toEqual([[{ kind: "command", text: "contact.txt", command: "cat contact.txt" }]]);
  expect(go("ls projects/web/hundo/README").lines[0][0]).toEqual({ kind: "command", text: "projects/web/hundo/README", command: "less projects/web/hundo/README" });
  expect(words(go("ls nope").lines)).toEqual(["ls: cannot access 'nope': No such file or directory"]);
});

test("ls of / is home", () => {
  expect(go("ls /").lines[0][0]).toEqual({ kind: "command", text: "projects/", command: "cd /projects && ls" });
});

test("cd moves the session, ~ and no argument go home, errors leave it", () => {
  expect(go("cd projects/web").session.cwd).toEqual(["projects", "web"]);
  expect(go("cd ..", at("projects", "web")).session.cwd).toEqual(["projects"]);
  expect(go("cd", at("projects")).session.cwd).toEqual([]);
  expect(go("cd ~", at("projects")).session.cwd).toEqual([]);
  expect(words(go("cd nope", at("projects")).lines)).toEqual(["cd: nope: No such file or directory"]);
  expect(go("cd nope", at("projects")).session.cwd).toEqual(["projects"]);
  expect(words(go("cd README").lines)).toEqual(["cd: README: Not a directory"]);
});

test("pwd prints the absolute path", () => {
  expect(words(go("pwd").lines)).toEqual(["/home/guest"]);
  expect(words(go("pwd", at("projects")).lines)).toEqual(["/home/guest/projects"]);
});

test("cat prints a file, a README by its slug, and says what is wrong", () => {
  expect(words(go("cat").lines)).toEqual(["cat: missing file operand"]);
  // The studio's Readme: its lead, a blank line, then its rest as blocks the renderer draws.
  expect(words(go("cat README").lines)).toEqual([
    "Jellycat Studio",
    "",
    "I'm Max.",
    "I design and build web and mobile apps",
    "in TypeScript, React and React Native.",
    "Contact: max@jellycat.fr",
    "",
    "blocks",
  ]);
  expect(go("cat README").lines.at(-1)).toEqual([{ kind: "blocks", blocks: STUDIO_REST }]);
  expect(go("cat contact.txt").lines[0]).toEqual([{ kind: "text", text: "Email    " }, { kind: "link", text: "max@jellycat.fr", href: "mailto:max@jellycat.fr" }]);
  expect(words(go("cat contact.txt").lines)).toEqual(["Email    max@jellycat.fr", "GitHub   github.com/salty-max", "LinkedIn linkedin.com/in/maxblanc"]);
  expect(go("cat projects/web/hundo/README").lines).toEqual([[{ kind: "readme", slug: "hundo" }]]);
  expect(go("cat nope projects README").lines.length).toBe(1 + 1 + 8);
  expect(words(go("cat nope").lines)).toEqual(["cat: nope: No such file or directory"]);
  expect(words(go("cat projects").lines)).toEqual(["cat: projects: Is a directory"]);
});

test("less and more page a file and end the line", () => {
  const r = go("less README && whoami");
  expect(r.lines).toEqual([]);
  // The studio's Readme is its own source, so the desktop's Terminal can open its window; its lines are what `cat` prints.
  expect(r.effects).toEqual([{ kind: "page", command: "less", path: "~/README", source: { kind: "studio", lines: go("cat README").lines } }]);
  expect(go("more contact.txt").effects).toEqual([{ kind: "page", command: "more", path: "~/contact.txt", source: { kind: "lines", lines: go("cat contact.txt").lines } }]);
  expect(go("more projects/web/hundo/README").effects).toEqual([{ kind: "page", command: "more", path: "~/projects/web/hundo/README", source: { kind: "readme", slug: "hundo" } }]);
});

test("less and more refuse as the mockup words it", () => {
  expect(words(go("less").lines)).toEqual(["less: missing file operand"]);
  expect(words(go("more").lines)).toEqual(["more: missing file operand"]);
  expect(words(go("less nope").lines)).toEqual(["less: nope: No such file or directory"]);
  expect(words(go("more nope").lines)).toEqual(["more: nope: No such file or directory"]);
  expect(words(go("less projects").lines)).toEqual(["less: projects: Is a directory"]);
  expect(words(go("more projects").lines)).toEqual(["more: projects: Is a directory"]);
  expect(go("less nope").effects).toEqual([]);
});

test("the path a page shows is resolved from where the session is", () => {
  expect(go("less hundo/README", at("projects", "web")).effects[0]).toMatchObject({ path: "~/projects/web/hundo/README" });
});

test("open prints the card and opens the project", () => {
  const r = go("open hun");
  expect(r.lines).toEqual([[{ kind: "card", slug: "hundo" }]]);
  expect(r.effects).toEqual([{ kind: "openProject", slug: "hundo" }]);
  expect(go("open Second Wind").effects).toEqual([{ kind: "openProject", slug: "second-wind" }]);
  expect(go("open lorekeeper's").effects).toEqual([{ kind: "openProject", slug: "lorekeepers-codex" }]);
});

test("open asks for a name or says none matches", () => {
  expect(go("open").lines).toEqual([[{ kind: "text", text: "open: name a project, for example: " }, { kind: "command", text: "open hundo", command: "open hundo" }]]);
  expect(words(go("open ZZ").lines)).toEqual(["open: no project matches 'zz'"]);
  expect(go("open zz").effects).toEqual([]);
});

test("view opens the viewer for a project with screenshots and ends the line", () => {
  const withShots = PROJECTS.find((p) => p.screenshots.length)!;
  const r = go(`view ${withShots.slug} && whoami`);
  expect(r.effects).toEqual([{ kind: "viewProject", slug: withShots.slug }]);
  expect(r.lines).toEqual([]);
});

test("view says a project has no screenshots, asks for a name, says none matches", () => {
  const without = PROJECTS.find((p) => !p.screenshots.length)!;
  expect(words(go(`view ${without.slug}`).lines)).toEqual([`view: ${without.slug}: no screenshots`]);
  expect(go(`view ${without.slug}`).effects).toEqual([]);
  expect(go("view").lines).toEqual([[{ kind: "text", text: "view: name a project, for example: " }, { kind: "command", text: "view hundo", command: "view hundo" }]]);
  expect(words(go("view zz").lines)).toEqual(["view: no project matches 'zz'"]);
});

test("gero opens the Lab, runs a program or lists them, as effects that end the line", () => {
  expect(go("gero").effects).toEqual([{ kind: "gero", action: "open" }]);
  expect(go("gero run fizzbuzz && whoami")).toMatchObject({ effects: [{ kind: "gero", action: "run", program: "fizzbuzz" }], lines: [] });
  expect(go("gero help").effects).toEqual([{ kind: "gero", action: "help" }]);
  expect(go("gero").lines).toEqual([]);
});

test("gero says what it takes when it is asked wrongly", () => {
  expect(words(go("gero run").lines)).toEqual(["gero: name a program, see gero help"]);
  expect(go("gero run").lines[0]).toContainEqual({ kind: "command", text: "gero help", command: "gero help" });
  expect(words(go("gero x").lines)).toEqual(["gero: use gero, gero run <program> or gero help"]);
  expect(words(go("gero run a b").lines)).toEqual(["gero: use gero, gero run <program> or gero help"]);
  expect(go("gero x && whoami").effects).toEqual([]);
  expect(words(go("gero x && whoami").lines)).toEqual(["gero: use gero, gero run <program> or gero help", "guest"]);
});

test("tree draws ~/projects with folders and project links", () => {
  const lines = go("tree").lines;
  const out = words(lines);
  expect(out.slice(0, 4)).toEqual(["~/projects", "|-- addons", "|   |-- goodwill", "|   |-- hearthtale"]);
  const web = out.indexOf("`-- web");
  expect(out.slice(web, web + 3)).toEqual(["`-- web", "    |-- farseer", "    |-- hundo"]);
  expect(out.at(-1)).toBe("    `-- wow-locker");
  expect(lines.length).toBe(1 + 4 + PROJECTS.length);
  expect(lines[1][1]).toEqual({ kind: "command", text: "addons", command: "cd ~/projects/addons && ls" });
  expect(lines[2][1]).toEqual({ kind: "project", text: "goodwill", slug: "goodwill" });
});

test("browse is an effect and ends the line", () => {
  const r = go("browse && whoami");
  expect(r.effects).toEqual([{ kind: "browse" }]);
  expect(r.lines).toEqual([]);
});

test("theme and crt set, or say how to", () => {
  expect(go("theme amber").effects).toEqual([{ kind: "theme", phosphor: "amber" }]);
  expect(go("theme green").effects).toEqual([{ kind: "theme", phosphor: "green" }]);
  expect(go("theme white").effects).toEqual([{ kind: "theme", phosphor: "white" }]);
  expect(words(go("theme pink").lines)).toEqual(["theme: use green, amber or white"]);
  expect(words(go("theme").lines)).toEqual(["theme: use green, amber or white"]);
  expect(go("crt off").effects).toEqual([{ kind: "crt", on: false }]);
  expect(go("crt on").effects).toEqual([{ kind: "crt", on: true }]);
  expect(words(go("crt maybe").lines)).toEqual(["crt: use on or off"]);
  expect(words(go("crt").lines)).toEqual(["crt: use on or off"]);
});

test("clear empties the log, even what came before it on the line", () => {
  expect(go("clear").effects).toEqual([{ kind: "clear" }]);
  const r = go("whoami && clear && pwd");
  expect(r.effects).toEqual([{ kind: "clear" }]);
  expect(words(r.lines)).toEqual(["/home/guest"]);
});

test("history numbers the lines, the current one included", () => {
  let session = newSession();
  session = go("ls", session).session;
  session = go("cd projects", session).session;
  const r = go("history", session);
  expect(words(r.lines)).toEqual(["   1  ls", "   2  cd projects", "   3  history"]);
  expect(r.session.history).toEqual(["ls", "cd projects", "history"]);
  expect(go("  ls  ").session.history).toEqual(["ls"]);
});

test("lastLogin prints the clock as the mockup does", () => {
  expect(words(lastLogin(NOW, "en"))).toEqual(["Last login: Fri Nov 20 2026 02:55 on tty1", ""]);
});

test("whoami, date, uname, echo", () => {
  expect(words(go("whoami").lines)).toEqual(["guest"]);
  expect(words(go("date").lines)).toEqual(["Fri Nov 20 2026 02:55:00"]);
  expect(words(go("uname").lines)).toEqual([OS_NAME]);
  expect(words(go("uname -a").lines)).toEqual([`${OS_NAME} ${OS_VERSION} jellycat tty1`]);
  expect(words(go("echo a   b  c").lines)).toEqual(["a b c"]);
  expect(go("echo").lines).toEqual([[]]);
});

describe("the hidden commands, unlisted", () => {
  // A fake machine (all a browser can give) and one that gives nothing, as Firefox gives no memory and a test's DOM no screen.
  const MACHINE = { memory: 16, processors: 8, width: 1280, height: 800 };
  const BUILT = { commit: "d74a2b3", time: new Date(2026, 11, 1, 19, 21, 13).toISOString() };
  const env = (locale: "en" | "fr", extra: object = {}) => ({ now: NOW, locale, machine: MACHINE, build: BUILT, ...extra });
  const say = (line: string, locale: "en" | "fr" = "en", extra?: object) => words(run(line, newSession(), env(locale, extra)).lines);

  test("the build's facts reach the tests, as the build writes them (vitest.config.ts's define)", () => {
    expect(BUILD.commit).toMatch(/^([0-9a-f]{7}|-)$/);
    expect(BUILD.time).not.toBeNull();
    expect(BUILD.credits.map((credit) => credit.name)).toEqual(["React", "React Router", "Base UI", "zustand", "VT323", "gero"]);
  });

  test("help doesn't list them", () => {
    const out = go("help").lines.flat().map((segment) => ("text" in segment ? segment.text : "")).join(" ");
    for (const name of ["dmesg", "uptime", "sectors", "bitmap", "-v"]) expect(out).not.toContain(name);
  });

  test("dmesg prints the boot's log: the banner, the labels dim and padded, the machine read now, the OS's counts", () => {
    expect(say("dmesg")).toEqual([
      "Jelly-OS 1.0 tty1",
      "Memory      at least 16 GB",
      "Processors  at least 8",
      "Screen      1280 x 800",
      "Clock       Fri Nov 20 2026 02:55:00",
      "Jelly HD    files 22, directories 25",
      "Projects    19: web 4, addons 11, engines 1, tools 3",
      "Lab         gero 0.5.5",
    ]);
    const lines = run("dmesg", newSession(), env("en")).lines;
    expect(lines[1]).toEqual([{ kind: "dim", text: "Memory      " }, { kind: "text", text: "at least 16 GB" }]);
    expect(lines.some((line) => words([line])[0].includes("Starting up"))).toBe(false);
  });

  test("dmesg in French, a machine that gives nothing is `-`", () => {
    expect(say("dmesg", "fr", { machine: {} })).toEqual([
      "Jelly-OS 1.0 tty1",
      "Mémoire     -",
      "Processeurs -",
      "Écran       -",
      "Horloge     ven. 20 nov. 2026 02:55:00",
      "Jelly HD    fichiers 22, dossiers 25",
      "Projets     19\u00a0: web 4, addons 11, moteurs 1, outils 3",
      "Labo        gero 0.5.5",
    ]);
    expect(say("dmesg", "en", { machine: undefined })[1]).toBe("Memory      -");
  });

  test("uname -v is the build: its commit and its time in date's format; uname and uname -a are as they were", () => {
    expect(say("uname -v")).toEqual(["d74a2b3 Tue Dec 01 2026 19:21:13"]);
    expect(say("uname -v", "fr")).toEqual(["d74a2b3 mar. 1 déc. 2026 19:21:13"]);
    expect(say("uname -v", "en", { build: { commit: "-", time: null } })).toEqual(["- -"]);
    expect(say("uname")).toEqual([OS_NAME]);
    expect(say("uname -a")).toEqual([`${OS_NAME} ${OS_VERSION} jellycat tty1`]);
    expect(say("uname -a -v")).toEqual([`${OS_NAME} ${OS_VERSION} jellycat tty1`]);
    // Without one given, the bundle's own.
    expect(words(go("uname -v").lines)[0]).toMatch(new RegExp(`^${BUILD.commit} `));
  });

  test("uptime is the time now and how long since the desktop started, as procps writes it", () => {
    const since = (minutes: number) => ({ started: new Date(NOW.getTime() - minutes * 60_000 - 7_000) });
    expect(say("uptime", "en", since(4))).toEqual(["02:55:00 up 4 min, 1 user"]);
    expect(say("uptime", "en", since(0))).toEqual(["02:55:00 up 0 min, 1 user"]);
    expect(say("uptime", "en", since(65))).toEqual(["02:55:00 up 1:05, 1 user"]);
    expect(say("uptime", "en", since(24 * 60 + 3))).toEqual(["02:55:00 up 1 day, 3 min, 1 user"]);
    expect(say("uptime", "en", since(2 * 24 * 60 + 65))).toEqual(["02:55:00 up 2 days, 1:05, 1 user"]);
    expect(say("uptime")).toEqual(["02:55:00 up 0 min, 1 user"]);
  });

  test("uptime in French", () => {
    const since = (minutes: number) => ({ started: new Date(NOW.getTime() - minutes * 60_000) });
    expect(say("uptime", "fr", since(4))).toEqual(["02:55:00 en marche depuis 4 min, 1 utilisateur"]);
    expect(say("uptime", "fr", since(24 * 60 + 65))).toEqual(["02:55:00 en marche depuis 1 jour, 1:05, 1 utilisateur"]);
    expect(say("uptime", "fr", since(3 * 24 * 60))).toEqual(["02:55:00 en marche depuis 3 jours, 0 min, 1 utilisateur"]);
  });

  test("sectors and bitmap ask the host for their windows, and end the line as gero does", () => {
    expect(go("sectors")).toMatchObject({ lines: [], effects: [{ kind: "sectors" }] });
    expect(go("bitmap")).toMatchObject({ lines: [], effects: [{ kind: "bitmap" }] });
    expect(go("bitmap && whoami")).toMatchObject({ lines: [], effects: [{ kind: "bitmap" }] });
    expect(go("whoami && sectors")).toMatchObject({ effects: [{ kind: "sectors" }] });
  });
});

test("logout and exit both log out and end the line", () => {
  for (const name of ["logout", "exit"]) {
    const r = go(`${name} && whoami`);
    expect(r.effects).toEqual([{ kind: "logout" }]);
    expect(r.lines).toEqual([]);
  }
});

test("&& runs each command in turn, with the cwd it left", () => {
  const r = go("cd projects && pwd && cd web && pwd");
  expect(words(r.lines)).toEqual(["/home/guest/projects", "/home/guest/projects/web"]);
  expect(r.session.cwd).toEqual(["projects", "web"]);
  expect(words(go("echo a&&echo b").lines)).toEqual(["a", "b"]);
  expect(words(go("&& echo a &&").lines)).toEqual(["a"]);
});

test("run does not change the session it is given", () => {
  const session = Object.freeze({ cwd: Object.freeze(["projects"]), history: Object.freeze(["ls"]) }) as Session;
  go("cd web && whoami", session);
  expect(session.cwd).toEqual(["projects"]);
  expect(session.history).toEqual(["ls"]);
});

test("lang prints the site's language and switches it to en or fr, and refuses anything else", () => {
  expect(words(run("lang", newSession(), { now: new Date(), locale: "fr" }).lines)).toEqual(["fr"]);
  expect(words(go("lang").lines)).toEqual(["en"]);
  expect(go("lang fr").effects).toEqual([{ kind: "lang", locale: "fr" }]);
  expect(go("lang en").effects).toEqual([{ kind: "lang", locale: "en" }]);
  expect(words(go("lang de").lines)).toEqual(["lang: use en or fr"]);
  expect(go("lang de").effects).toEqual([]);
  // The line ends at the switch: what follows would run in the old language.
  expect(go("lang fr && help").lines).toEqual([]);
  expect(go("lang fr && less contact.txt").effects).toEqual([{ kind: "lang", locale: "fr" }]);
  // The language already shown: nothing is drawn again, so the line goes on.
  expect(words(go("lang en && whoami").lines)).toEqual(["guest"]);
});

describe("in French", () => {
  const fr = (line: string, session: Session = newSession()) => run(line, session, { now: NOW, locale: "fr" });

  test("the welcome and the last login; the names in them stay names", () => {
    expect(words(welcome("fr"))).toEqual(["Jellycat Studio. Tapez help pour les commandes, ou cliquez sur un nom.", "Essayez\u00a0: ls  tree  open hundo  browse", ""]);
    expect(words(lastLogin(NOW, "fr"))).toEqual(["Dernière connexion\u00a0: ven. 20 nov. 2026 02:55 sur tty1", ""]);
  });

  test("help keeps the commands and its column, the placeholders and the descriptions in French", () => {
    const out = words(fr("help").lines);
    expect(out).toContain("ls [dossier]      lister un dossier");
    expect(out).toContain("cat <fichier>     afficher un fichier");
    expect(out).toContain("gero run <nom>    exécuter un programme du Labo");
    expect(out).toContain("theme <couleur>   green, amber ou white");
    expect(out).toContain("crt on|off        effets du tube");
    expect(out.at(-1)).toBe("clear  history  pwd  whoami  date  uname  echo  logout");
    // Every description starts in the same column as in English.
    const english = words(go("help").lines);
    for (const [index, line] of out.slice(0, -1).entries()) expect(line.slice(0, 18).trimEnd().split(" ")[0]).toBe(english[index]!.split(" ")[0]);
    for (const line of out.slice(0, -1)) expect(line[17]).toBe(" ");
  });

  test("the messages read as GNU's French: the program, its colon, the message", () => {
    expect(words(fr("nope").lines)).toEqual(["jsh: nope\u00a0: commande introuvable"]);
    expect(words(fr("cat nope").lines)).toEqual(["cat: nope\u00a0: Aucun fichier ou dossier de ce type"]);
    expect(words(fr("cat projects").lines)).toEqual(["cat: projects\u00a0: Est un dossier"]);
    expect(words(fr("cat").lines)).toEqual(["cat: opérande de fichier manquant"]);
    expect(words(fr("cd README").lines)).toEqual(["cd: README\u00a0: N'est pas un dossier"]);
    expect(words(fr("cd nope").lines)).toEqual(["cd: nope\u00a0: Aucun fichier ou dossier de ce type"]);
    expect(words(fr("ls nope").lines)).toEqual(["ls: impossible d'accéder à 'nope'\u00a0: Aucun fichier ou dossier de ce type"]);
    expect(words(fr("less").lines)).toEqual(["less: opérande de fichier manquant"]);
    expect(words(fr("less projects").lines)).toEqual(["less: projects\u00a0: Est un dossier"]);
    expect(words(fr("open").lines)).toEqual(["open: indiquez un projet, par exemple\u00a0: open hundo"]);
    expect(words(fr("open zzz").lines)).toEqual(["open: aucun projet ne correspond à 'zzz'"]);
    expect(words(fr("gero run").lines)).toEqual(["gero: indiquez un programme, voir gero help"]);
    expect(words(fr("gero x").lines)).toEqual(["gero: utilisez gero, gero run <programme> ou gero help"]);
    expect(words(fr("theme pink").lines)).toEqual(["theme: utilisez green, amber ou white"]);
    expect(words(fr("crt maybe").lines)).toEqual(["crt: utilisez on ou off"]);
    expect(words(fr("lang de").lines)).toEqual(["lang: utilisez en ou fr"]);
    expect(words(fr("lang").lines)).toEqual(["fr"]);
  });

  test("a project without screenshots says so in French", () => {
    const bare = PROJECTS.find((project) => !project.screenshots.length);
    if (bare) expect(words(fr(`view ${bare.slug}`).lines)).toEqual([`view: ${bare.slug}\u00a0: aucune capture d'écran`]);
  });

  test("date is GNU's French, and the names, paths and listings stay as they are", () => {
    expect(words(fr("date").lines)).toEqual(["ven. 20 nov. 2026 02:55:00"]);
    expect(words(fr("ls").lines)).toEqual(words(go("ls").lines));
    expect(words(fr("tree").lines)).toEqual(words(go("tree").lines));
    expect(words(fr("pwd && whoami && uname -a").lines)).toEqual(words(go("pwd && whoami && uname -a").lines));
  });

  test("~/README is the studio's Readme in the language", async () => {
    const { studioReadme } = await import("./studio");
    const { studioRest } = await import("./studio-readme");
    const page = fr("less README").effects[0];
    expect(page).toMatchObject({ kind: "page", source: { kind: "studio" } });
    const lines = page?.kind === "page" && page.source.kind !== "readme" ? page.source.lines : [];
    expect(words(lines.slice(0, 1))).toEqual([studioReadme("fr")[0]!.map((span) => (typeof span === "string" ? span : span.text)).join("")]);
    expect(lines.at(-1)).toEqual([{ kind: "blocks", blocks: studioRest("fr") }]);
  });
});
