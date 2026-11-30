// vercel.json's routes, applied as Vercel applies them in the subset the site uses (docs/i18n-plan.md, 1b): the rules before the first
// `handle` run before the files, those after `{ "handle": "error" }` once no file answered. A rule's `src` is matched case-insensitively
// against the address as it was sent (still percent-encoded, as Vercel matches it), and a `has` or `missing` value against the whole
// cookie or header. scripts/serve.mjs serves the build with it, so the end-to-end tests check the very rules that ship, and
// vercel-routes.test.ts puts the rules through it.

/** The rules of each phase, from vercel.json's parsed `routes`. */
export function phases(routes) {
  const main = [];
  const error = [];
  let phase = "main";
  for (const route of routes) {
    if (route.handle) phase = route.handle;
    else if (phase === "main") main.push(route);
    else if (phase === "error") error.push(route);
  }
  return { main, error };
}

function cookies(header) {
  return Object.fromEntries(
    (header ?? "")
      .split(";")
      .map((part) => part.trim().split("="))
      .filter(([name]) => name)
      .map(([name, ...value]) => [name, value.join("=")]),
  );
}

function present(headers, condition) {
  const value = condition.type === "cookie" ? cookies(headers.cookie)[condition.key] : condition.type === "header" ? headers[condition.key.toLowerCase()] : undefined;
  if (value === undefined) return false;
  return condition.value === undefined || new RegExp(`^(?:${condition.value})$`).test(String(value));
}

function match(headers, route, path) {
  const found = new RegExp(route.src, route.caseSensitive ? "" : "i").exec(path);
  if (!found || (route.has ?? []).some((condition) => !present(headers, condition)) || (route.missing ?? []).some((condition) => present(headers, condition))) return null;
  return found;
}

const fill = (text, found) => text.replace(/\$(\d+)/g, (_, index) => found[Number(index)] ?? "");

/**
 * What the rules before the files make of a request: the headers they add, and a redirect (`status` and its `Location` among the
 * headers), a refusal (`status` 400 and up: the error phase answers), or a file to serve instead (`rewrite`), or none of those.
 * `headers` are the request's, lower-cased names.
 */
export function before(main, headers, path) {
  const out = { headers: {}, status: undefined, rewrite: undefined };
  for (const route of main) {
    const found = match(headers, route, path);
    if (!found) continue;
    for (const [name, value] of Object.entries(route.headers ?? {})) out.headers[name] = fill(value, found);
    if (route.status) {
      out.status = route.status;
      return out;
    }
    if (route.dest) out.rewrite = fill(route.dest, found);
    if (!route.continue) break;
  }
  return out;
}

/** The error phase's answer for a request no file answered: the file to serve and its status, or `undefined` for Vercel's own 404 page. */
export function afterMiss(error, headers, path) {
  const route = error.find((each) => match(headers, each, path));
  return route?.dest ? { file: route.dest, status: route.status ?? 404 } : undefined;
}
