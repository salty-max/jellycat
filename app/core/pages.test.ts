import { FACTS, HOST } from "./legal";
import { CONTACT_PAGE, HOME_PAGE, LEGAL_PAGE, PAGES, pageByPath } from "./pages";
import { PROJECTS } from "./projects";
import { CONTACT_EMAIL, STUDIO_NAME } from "./studio";

test("the home page comes first, at /", () => {
  expect(PAGES[0]).toBe(HOME_PAGE);
  expect(HOME_PAGE.path).toBe("/");
  expect(HOME_PAGE.title).toBe(STUDIO_NAME);
});

test("every project has its page, at its address, named and described as in the data", () => {
  for (const project of PROJECTS) {
    const page = pageByPath(`/projects/${project.slug}`);
    expect(page, project.slug).toEqual({
      kind: "project",
      slug: project.slug,
      path: `/projects/${project.slug}`,
      title: `${project.name} · ${STUDIO_NAME}`,
      description: project.description,
    });
  }
  expect(PAGES.filter((page) => page.kind === "project").map((page) => page.kind === "project" && page.slug)).toEqual(
    PROJECTS.map((project) => project.slug),
  );
});

test("the contact page comes after the projects, at /contact, described by the line the form carries", () => {
  expect(PAGES.at(-2)).toBe(CONTACT_PAGE);
  expect(pageByPath("/contact")).toEqual({
    kind: "contact",
    path: "/contact",
    title: `Contact · ${STUDIO_NAME}`,
    description: `A message from this page goes by email to ${CONTACT_EMAIL}.`,
  });
});

test("the mentions légales come last, at /mentions-legales, named in French", () => {
  expect(PAGES.at(-1)).toBe(LEGAL_PAGE);
  expect(pageByPath("/mentions-legales")).toEqual({
    kind: "legal",
    path: "/mentions-legales",
    title: `Mentions légales · ${STUDIO_NAME}`,
    description: "Mentions légales de jellycat.fr\u00a0: l'éditeur, l'hébergeur et les données personnelles.",
  });
});

test("no page's title or description holds the publisher's address or phone, or the host's address", () => {
  const facts = "address" in FACTS ? [FACTS.address, FACTS.phone] : [];
  for (const page of PAGES) {
    for (const fact of [...facts, HOST.street]) {
      expect(page.title, page.path).not.toContain(fact);
      expect(page.description, page.path).not.toContain(fact);
    }
  }
});

test("paths are unique and start at the root", () => {
  const paths = PAGES.map((page) => page.path);
  expect(new Set(paths).size).toBe(paths.length);
  for (const path of paths) expect(path).toMatch(/^\/([a-z0-9-]+(\/[a-z0-9-]+)*)?$/);
});

test("every page has a title and a description, neither empty nor padded", () => {
  for (const page of PAGES) {
    for (const text of [page.title, page.description]) {
      expect(text, page.path).not.toBe("");
      expect(text.trim(), page.path).toBe(text);
    }
  }
});

test("an address with no page has none", () => {
  expect(pageByPath("/projects/no-such")).toBeUndefined();
  expect(pageByPath("/projects")).toBeUndefined();
});
