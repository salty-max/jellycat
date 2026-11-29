// Serves build/client the way Vercel does: a file at its path, a folder's index.html, and 404.html with a 404 status for anything
// else. `pnpm preview` and the end-to-end tests use it, so a missing page shows up here as it would in production. It listens on
// every address unless SERVE_HOST names one: the end-to-end run passes 127.0.0.1 (playwright.config.ts says why).
// It exits by itself once one of the processes above it is gone, so a probe started through a wrapper and never stopped doesn't
// pile up. SERVE_DETACH=1 turns that off for a server meant to outlive its starter.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import sirv from "sirv";

const ROOT = "build/client";
const PORT = Number(process.env.PORT ?? 4173);
const HOST = process.env.SERVE_HOST;
const notFound = readFileSync(`${ROOT}/404.html`);

const files = sirv(ROOT, {
  etag: true,
  onNoMatch: (_req, res) => {
    res.statusCode = 404;
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.end(notFound);
  },
});

createServer(files).listen(PORT, HOST, () => console.log(`build/client on http://${HOST ?? "localhost"}:${PORT}`));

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
