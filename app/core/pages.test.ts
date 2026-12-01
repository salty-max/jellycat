import { FACTS, HOST } from "./legal";
import { CONTACT_PAGE, HOME_PAGE, LEGAL_PAGE, PAGES, pageByPath, pagesFor } from "./pages";
import { PROJECTS, projectIn } from "./projects";
import { CONTACT_EMAIL, STUDIO_NAME } from "./studio";

test("the home page comes first, at /", () => {
  expect(PAGES[0]).toBe(HOME_PAGE);
  expect(HOME_PAGE.path).toBe("/");
  expect(HOME_PAGE.title).toBe(STUDIO_NAME);
});

test("every project has its page, at its address, named and described as in the data", () => {
  for (const project of PROJECTS) {
    const page = pageByPath(`/projects/${project.slug}`, "en");
    expect(page, project.slug).toEqual({
      kind: "project",
      slug: project.slug,
      path: `/projects/${project.slug}`,
      title: `${project.name} · ${STUDIO_NAME}`,
      description: project.description,
      locale: "en",
    });
  }
  expect(PAGES.filter((page) => page.kind === "project").map((page) => page.kind === "project" && page.slug)).toEqual(
    PROJECTS.map((project) => project.slug),
  );
});

test("the contact page comes after the projects, at /contact, described by the line the form carries", () => {
  expect(PAGES.at(-2)).toBe(CONTACT_PAGE);
  expect(pageByPath("/contact", "en")).toEqual({
    kind: "contact",
    path: "/contact",
    title: `Contact · ${STUDIO_NAME}`,
    description: `A message from this page goes by email to ${CONTACT_EMAIL}.`,
    locale: "en",
  });
});

test("the mentions légales come last, at /legal-notice, named in each language's own words", () => {
  expect(PAGES.at(-1)).toBe(LEGAL_PAGE);
  expect(pageByPath("/legal-notice", "en")).toEqual({
    kind: "legal",
    path: "/legal-notice",
    title: `Legal notice · ${STUDIO_NAME}`,
    description: "Legal notice for jellycat.fr: the publisher, the host and personal data.",
    locale: "en",
  });
  expect(pageByPath("/legal-notice", "fr")).toEqual({
    kind: "legal",
    path: "/legal-notice",
    title: `Mentions légales · ${STUDIO_NAME}`,
    description: "Mentions légales de jellycat.fr\u00a0: l'éditeur, l'hébergeur et les données personnelles.",
    locale: "fr",
  });
});

test("each language has every page, at the same address, in the same order, with its own title and description", () => {
  const fr = pagesFor("fr");
  expect(fr.map((page) => page.path)).toEqual(PAGES.map((page) => page.path));
  for (const page of fr) expect(page.locale).toBe("fr");
  expect(pageByPath("/", "fr")?.description).toMatch(/^Le portfolio de Max\u00a0: /);
  expect(pageByPath("/contact", "fr")?.description).toBe(`Un message depuis cette page part par e-mail à ${CONTACT_EMAIL}.`);
  for (const project of PROJECTS) expect(pageByPath(`/projects/${project.slug}`, "fr")?.description).toBe(projectIn(project, "fr").description);
});

test("no page's title or description holds the publisher's address or phone, or the host's address", () => {
  const facts = "address" in FACTS ? [FACTS.address, FACTS.phone] : [];
  for (const page of [...PAGES, ...pagesFor("fr")]) {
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
  for (const page of [...PAGES, ...pagesFor("fr")]) {
    for (const text of [page.title, page.description]) {
      expect(text, page.path).not.toBe("");
      expect(text.trim(), page.path).toBe(text);
    }
  }
});

test("an address with no page has none", () => {
  expect(pageByPath("/projects/no-such", "en")).toBeUndefined();
  expect(pageByPath("/projects", "en")).toBeUndefined();
});
