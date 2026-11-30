// Serves build/client the way Vercel does: vercel.json's routes first (the language each page is served in, the French prerender
// under _fr/ at the page's own address: docs/i18n-plan.md, 1b), then a file at its path or a folder's index.html, then the routes'
// error phase and 404.html with a 404 status for anything else. It reads vercel.json itself, so the end-to-end tests check the very
// rules that ship. `pnpm preview` and the end-to-end tests use it, so a missing page shows up here as it would in production. It
// listens on every address unless SERVE_HOST names one: the end-to-end run passes 127.0.0.1 (playwright.config.ts says why).
// It exits by itself once one of the processes above it is gone, so a probe started through a wrapper and never stopped doesn't
// pile up. SERVE_DETACH=1 turns that off for a server meant to outlive its starter.
import { spawnSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import sirv from "sirv";
import { afterMiss, before, phases } from "./vercel-routes.mjs";

const ROOT = "build/client";
const PORT = Number(process.env.PORT ?? 4173);
const HOST = process.env.SERVE_HOST;
const notFound = readFileSync(`${ROOT}/404.html`);

const files = sirv(ROOT, { etag: true });

const { main: MAIN, error: ERROR } = phases(JSON.parse(readFileSync("vercel.json", "utf8")).routes);

const isFile = (path) => {
  try {
    return statSync(join(ROOT, decodeURIComponent(path))).isFile();
  } catch {
    return false;
  }
};

// No file answered: the error phase's rule that matches (the French 404 for a French visitor), else 404.html.
function missing(req, res, path) {
  const answer = afterMiss(ERROR, req.headers, path);
  res.statusCode = answer?.status ?? 404;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.end(answer ? readFileSync(join(ROOT, answer.file)) : notFound);
}

function serve(req, res) {
  // The address as it was sent, dot segments, doubled slashes and percent-encoding kept, as Vercel matches it.
  const [path, query] = req.url.split("?");
  const { headers, status, rewrite } = before(MAIN, req.headers, path);
  for (const [name, value] of Object.entries(headers)) res.setHeader(name, value);
  if (status >= 300 && status < 400) {
    res.statusCode = status;
    return res.end();
  }
  if (status >= 400) return missing(req, res, path);
  // A page served in the visitor's language (its route varies on the cookie) is always sent whole. Its English and French prerenders
  // are written in the same millisecond and can come out the same size, and sirv's weak ETag is the size and the time: a browser holding
  // one language's page would be answered 304 when it asks for the other, and show the first. Vercel's ETag hashes the content.
  if (/\bcookie\b/i.test(headers.Vary ?? "")) delete req.headers["if-none-match"];
  // A rewrite to a file that isn't there serves the address's own, as Vercel did when S0 tried it (docs/i18n-plan.md).
  if (rewrite && isFile(rewrite)) req.url = rewrite + (query === undefined ? "" : `?${query}`);
  files(req, res, () => missing(req, res, path));
}

createServer(serve).listen(PORT, HOST, () => console.log(`build/client on http://${HOST ?? "localhost"}:${PORT}`));

// The starter is the whole chain of processes above this one, not only the parent: a shim (Volta's `node`, a `pnpm`) can stay alive
// after what started it is gone, and then the parent never changes. Any ancestor gone (up to, not including, pid 1) means nobody
// wants the server, and so does a parent that is already pid 1: the starter died before this line ran.
if (process.env.SERVE_DETACH !== "1") {
  if (process.ppid === 1) process.exit(0);
  const ancestors = [];
  for (let pid = process.ppid; pid > 1; ) {
    ancestors.push(pid);
    const next = Number(spawnSync("ps", ["-o", "ppid=", "-p", String(pid)], { encoding: "utf8" }).stdout);
    pid = next > 1 && !ancestors.includes(next) ? next : 0;
  }
  const alive = (pid) => {
    try {
      process.kill(pid, 0);
      return true;
    } catch (error) {
      return error.code === "EPERM";
    }
  };
  setInterval(() => ancestors.every(alive) || process.exit(0), 500).unref();
}
