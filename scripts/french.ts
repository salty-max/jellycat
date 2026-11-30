// The French prerender (docs/i18n-plan.md, 1a). React Router prerenders every page once, in English: for each address it sends the
// server build a request for the page's data (`<path>.data`), then one for its HTML with that data in a header, and writes both. This
// sends the same two requests for every page again, with the cookie the edge reads (`jc-lang=fr`), so the root loader gives French, and
// writes what comes back under `_fr/`, which no address names: vercel.json's routes serve those files at the page's own address to a
// visitor whose cookie or browser says French. The path is the page's own, so the client hydrates the French HTML on the same routes.
//
// The headers and `IS_RR_BUILD_REQUEST` are React Router's prerender's (read in @react-router/dev 8.5.1's vite.js, createDataRequest and
// createRouteRequest, and react-router's server-runtime/server.js), not its API: `assertFrench` checks every file came out French, the
// e2e tests hydrate them, and the React Router packages only move together, on purpose.

import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { createRequestHandler, type ServerBuild } from "react-router";
import { LOCALE_COOKIE } from "../app/i18n/locale";

/** Where the French files go, under the client build: a folder no address names (vercel.json refuses a request for it). */
export const FRENCH_DIR = "_fr";

/** A page's data file, as React Router names it: `/_.data` for the home page, `/projects/hundo.data` for `/projects/hundo`. */
export const dataPath = (path: string) => (path === "/" ? "/_.data" : `${path}.data`);

/** A page's HTML file: `/index.html`, `/projects/hundo/index.html`. */
export const htmlPath = (path: string) => (path === "/" ? "/index.html" : `${path}/index.html`);

async function write(file: string, contents: string): Promise<void> {
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, contents);
}

/**
 * Writes every page's French HTML and data under `<client>/_fr/`, from the server build React Router left in `<buildDirectory>/server`.
 * `paths` are the prerendered addresses, `/404` among them: its HTML becomes `_fr/404.html`, as the English one becomes `404.html`.
 */
export async function prerenderFrench(buildDirectory: string, paths: readonly string[]): Promise<void> {
  const client = join(buildDirectory, "client");
  const build = (await import(pathToFileURL(join(buildDirectory, "server", "index.js")).href)) as ServerBuild;
  const handle = createRequestHandler(build, "production");
  const cookie = `${LOCALE_COOKIE}=fr`;
  const before = process.env.IS_RR_BUILD_REQUEST;
  process.env.IS_RR_BUILD_REQUEST = "yes";
  try {
    for (const path of paths) {
      const data = await handle(new Request(`http://localhost${dataPath(path)}`, { headers: { "X-React-Router-Prerender": "yes", Cookie: cookie } }));
      if (!data.ok) throw new Error(`French prerender: ${dataPath(path)} answered ${data.status}`);
      const body = await data.text();
      await write(join(client, FRENCH_DIR, dataPath(path)), body);

      const headers = new Headers({ "X-React-Router-Prerender": "yes", Cookie: cookie });
      // React Router hands the data over in a header when it is small enough, as its own prerender does; above that, the loaders run again.
      const encoded = encodeURI(body);
      if (encoded.length < 8 * 1024) headers.set("X-React-Router-Prerender-Data", encoded);
      const html = await handle(new Request(`http://localhost${path === "/" ? "/" : `${path}/`}`, { headers }));
      if (!html.ok) throw new Error(`French prerender: ${path} answered ${html.status}`);
      await write(join(client, FRENCH_DIR, htmlPath(path)), await html.text());
    }
  } finally {
    if (before === undefined) delete process.env.IS_RR_BUILD_REQUEST;
    else process.env.IS_RR_BUILD_REQUEST = before;
  }
  await rename(join(client, FRENCH_DIR, "404", "index.html"), join(client, FRENCH_DIR, "404.html"));
  await rm(join(client, FRENCH_DIR, "404"), { recursive: true });
}

/**
 * Stops the build unless every page has its French HTML and data, each French HTML says it is French and its English twin English,
 * and both name the same route modules (so the client hydrates the French on the routes it matches at that address): a change in
 * React Router's prerender that the pass no longer follows shows here, not on the site.
 */
export async function assertFrench(buildDirectory: string, paths: readonly string[]): Promise<void> {
  const client = join(buildDirectory, "client");
  const lang = (html: string) => /<html[^>]*\slang="([a-z]+)"/.exec(html)?.[1];
  const routes = (html: string) => /window\.__reactRouterRouteModules = (\{[^}]*\})/.exec(html)?.[1];
  for (const path of paths) {
    const page = path === "/404" ? "/404.html" : htmlPath(path);
    const french = await readFile(join(client, FRENCH_DIR, page), "utf8");
    const english = await readFile(join(client, page), "utf8");
    if (lang(french) !== "fr") throw new Error(`French prerender: ${FRENCH_DIR}${page} isn't <html lang="fr">`);
    if (lang(english) !== "en") throw new Error(`French prerender: ${page} isn't <html lang="en">`);
    if (!routes(english) || routes(french) !== routes(english)) throw new Error(`French prerender: ${FRENCH_DIR}${page} doesn't name ${page}'s route modules`);
    if (path !== "/404") await readFile(join(client, FRENCH_DIR, dataPath(path)));
  }
}
