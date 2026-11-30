import { readFileSync } from "node:fs";
import { PAGES } from "../app/core/pages";
import { dataPath, htmlPath } from "./french";
import { afterMiss, before, phases, type Route } from "./vercel-routes.mjs";

// vercel.json's routes (docs/i18n-plan.md, 1b), put through the same code scripts/serve.mjs serves the build with.
const { main, error } = phases((JSON.parse(readFileSync("vercel.json", "utf8")) as { routes: Route[] }).routes);

const FR = { cookie: "jc-lang=fr" };
const EN = { cookie: "jc-lang=en" };
const lang = (value: string) => ({ "accept-language": value });

test("a page and its data are served from _fr/ when the cookie says French, or the browser's first language does with no cookie", () => {
  for (const { path } of PAGES) {
    for (const headers of [FR, lang("fr-FR,fr;q=0.9,en;q=0.8"), lang("fr"), lang("fr-CA"), { ...FR, ...lang("en-US") }]) {
      expect(before(main, headers, path), `${path} ${JSON.stringify(headers)}`).toMatchObject({ rewrite: `/_fr${htmlPath(path)}`, headers: { "Content-Language": "fr" } });
      expect(before(main, headers, dataPath(path)).rewrite, dataPath(path)).toBe(`/_fr${dataPath(path)}`);
    }
    for (const headers of [{}, EN, lang("en-US,en;q=0.9,fr;q=0.8"), lang("fy-NL"), { ...EN, ...lang("fr") }]) {
      expect(before(main, headers, path), `${path} ${JSON.stringify(headers)}`).toMatchObject({ rewrite: undefined, headers: { "Content-Language": "en" } });
    }
  }
});

test("every page's answer varies with the cookie and the browser's language", () => {
  for (const { path } of PAGES) for (const headers of [{}, FR]) expect(before(main, headers, path).headers.Vary, path).toBe("Cookie, Accept-Language");
});

test("the old address of the mentions redirects to their one address", () => {
  expect(before(main, {}, "/mentions-legales")).toMatchObject({ status: 308, headers: { Location: "/legal-notice" } });
});

test("the French files are never served at their own address, in any of its encoded forms", () => {
  for (const path of ["/_fr", "/_fr/", "/_fr/index.html", "/%5Ffr/index.html", "/%5ffr/index.html", "/_%66r/index.html", "/_f%72/", "/_FR/index.html", "/_fr%2Findex.html"]) {
    expect(before(main, FR, path).status, path).toBe(404);
  }
  expect(before(main, {}, "/_frx").status).toBeUndefined();
});

test("an address with no file gets the French 404 when the visitor is French, and Vercel's own otherwise; /api keeps Vercel's", () => {
  expect(afterMiss(error, FR, "/nope")).toEqual({ file: "/_fr/404.html", status: 404 });
  expect(afterMiss(error, lang("fr-FR"), "/projects/no-such")).toEqual({ file: "/_fr/404.html", status: 404 });
  expect(afterMiss(error, { ...EN, ...lang("fr") }, "/nope")).toBeUndefined();
  expect(afterMiss(error, {}, "/nope")).toBeUndefined();
  expect(afterMiss(error, FR, "/api/contact")).toBeUndefined();
});
