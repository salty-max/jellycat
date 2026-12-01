import { absolutePath, findProject, fileText, homePath, nodeAt, readmePath, resolve, sortedChildren, HOME, type FsDir } from "./fs";
import { FOLDERS, PROJECTS } from "./projects";

test("home holds README, contact.txt, legal-notice.txt and projects", () => {
  expect(sortedChildren(HOME).map((n) => n.name)).toEqual(["projects", "contact.txt", "legal-notice.txt", "README"]);
});

test("projects holds the four folders, sorted", () => {
  const projects = nodeAt(["projects"], "en");
  expect(projects?.kind === "dir" && sortedChildren(projects).map((n) => n.name)).toEqual(["addons", "engines", "tools", "web"]);
  expect([...FOLDERS].sort()).toEqual(["addons", "engines", "tools", "web"]);
});

test("every project is a directory holding its README, and nothing else", () => {
  for (const project of PROJECTS) {
    const node = nodeAt(["projects", project.folder, project.slug], "en");
    expect(node?.kind).toBe("dir");
    if (node?.kind !== "dir") continue;
    expect(node.project).toBe(project);
    expect(node.children).toEqual([{ kind: "readme", name: "README", project }]);
    expect(nodeAt(["projects", project.folder, `${project.slug}.txt`], "en")).toBeNull();
    expect(readmePath(project)).toBe(`~/projects/${project.folder}/${project.slug}/README`);
  }
});

test("a directory sorts before a file, then by name", () => {
  expect(sortedChildren(HOME).map((n) => n.kind)).toEqual(["dir", "file", "file", "file"]);
});

test("resolve takes ~, a leading /, . and ..", () => {
  expect(resolve(["projects"], "web")).toEqual(["projects", "web"]);
  expect(resolve(["projects", "web"], "..")).toEqual(["projects"]);
  expect(resolve(["projects", "web"], "~")).toEqual([]);
  expect(resolve(["projects"], "~/projects/./web/")).toEqual(["projects", "web"]);
  expect(resolve(["projects"], "/projects")).toEqual(["projects"]);
  expect(resolve([], "../..")).toEqual([]);
  expect(resolve(["projects"], ".")).toEqual(["projects"]);
});

test("nodeAt finds files and refuses a path through one", () => {
  expect(nodeAt([], "en")).toBe(HOME);
  expect(nodeAt(["README"], "en")?.kind).toBe("file");
  expect(nodeAt(["README", "x"], "en")).toBeNull();
  expect(nodeAt(["nope"], "en")).toBeNull();
  expect(nodeAt(["constructor"], "en")).toBeNull();
});

test("paths print as ~ and /home/guest", () => {
  expect(homePath([])).toBe("~");
  expect(homePath(["projects", "web"])).toBe("~/projects/web");
  expect(absolutePath([])).toBe("/home/guest");
  expect(absolutePath(["projects"])).toBe("/home/guest/projects");
});

test("fileText is the file as plain text, the studio Readme's rest after its lead", () => {
  const node = nodeAt(["contact.txt"], "en");
  expect(node?.kind === "file" && fileText(node)).toContain("max@jellycat.fr");
  const readme = nodeAt(["README"], "en");
  expect(readme?.kind === "file" && fileText(readme)).toMatch(/Contact: max@jellycat\.fr\n\nMy own projects are in the projects folder[^]*\nLanguages\n\nFrench \(native\)/);
});

test("the studio's files are in the language asked for: README, contact.txt and legal-notice.txt, under the same names", () => {
  const text = (name: string, locale: "en" | "fr") => {
    const node = nodeAt([name], locale);
    return node?.kind === "file" ? fileText(node) : "";
  };
  expect(text("contact.txt", "en")).toMatch(/^Email {4}max@jellycat\.fr/);
  expect(text("contact.txt", "fr")).toMatch(/^E-mail {3}max@jellycat\.fr/);
  expect(text("legal-notice.txt", "en")).toMatch(/^# Legal notice\n\n## Publisher\n/);
  expect(text("legal-notice.txt", "en")).not.toContain("Mentions légales");
  expect(text("legal-notice.txt", "fr")).toMatch(/^# Mentions légales\n\n## Éditeur\n/);
  expect(text("legal-notice.txt", "fr")).not.toContain("Legal notice");
  expect(text("README", "fr")).toMatch(/^Jellycat Studio\n\nJe suis Max\.[^]*\n\nMes propres projets[^]*\nLangues\n\nFrançais \(langue maternelle\)/);
  expect(nodeAt([], "fr")?.kind === "dir" && sortedChildren(nodeAt([], "fr") as FsDir).map((node) => node.name)).toEqual(sortedChildren(HOME).map((node) => node.name));
});

test("findProject takes a slug or a name's start, in the data's order", () => {
  expect(findProject("hun")?.slug).toBe("hundo");
  expect(findProject("lorekeeper's")?.slug).toBe("lorekeepers-codex");
  expect(findProject("second w")?.slug).toBe("second-wind");
  expect(findProject("zzz")).toBeUndefined();
});
