// The build's facts (app/core/build.ts), worked out when Vite loads its config and written into the bundle as one `define`:
//
// - the commit: Vercel's `VERCEL_GIT_COMMIT_SHA`, else GitHub Actions' `GITHUB_SHA`, else `git rev-parse HEAD`, else `-`, cut to 7;
// - the time of the build, kept in the process's environment so the client and the server bundles of one build agree;
// - the credits: what the visitor's browser runs, each version read from its own package in node_modules. React is `react` and
//   `react-dom`, which must be one version. Not `isbot` nor `@react-router/node`, which run only at build. VT323's licence is
//   @fontsource/vt323's (the font's, OFL-1.1; the package's version is Fontsource's, not the font's, so none is shown). gero is no
//   package: its version is the Lab's pin (app/lab/gero.ts) and its licence gero's LICENSE, MIT.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { BuildFacts, Credit } from "../app/core/build.ts";
import { GERO_VERSION } from "../app/lab/gero.ts";

type Env = Record<string, string | undefined>;

/** A commit's short sha as git shows it. */
const short = (sha: string) => sha.trim().slice(0, 7);

/** The commit HEAD names, or null outside a git checkout (a tarball, a sandbox without git). */
export function gitHead(cwd: string): string | null {
  try {
    return execFileSync("git", ["rev-parse", "HEAD"], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  } catch {
    return null;
  }
}

/** The commit the build is of: the host's variable first (Vercel's checkout has no `.git`), then git, then `-`. */
export function commitOf(env: Env, git: () => string | null): string {
  const sha = env.VERCEL_GIT_COMMIT_SHA || env.GITHUB_SHA || git();
  return sha?.trim() ? short(sha) : "-";
}

/** SPDX ids as the credits name them. */
const LICENCES: Record<string, string> = { MIT: "MIT", "OFL-1.1": "SIL Open Font License 1.1" };
const licenceName = (spdx: string) => LICENCES[spdx] ?? spdx;

type Package = { version: string; license: string };
const readPackage = (root: string, name: string): Package => JSON.parse(readFileSync(join(root, "node_modules", name, "package.json"), "utf8"));

/** The libraries the browser runs, by the name the credits give them, and the packages each is. */
const LIBRARIES: [name: string, packages: string[]][] = [
  ["React", ["react", "react-dom"]],
  ["React Router", ["react-router"]],
  ["Base UI", ["@base-ui/react"]],
  ["zustand", ["zustand"]],
];

/** The credits, in About's order: the libraries, the font, gero. */
export function readCredits(root: string): Credit[] {
  const libraries = LIBRARIES.map(([name, packages]): Credit => {
    const read = packages.map((each) => readPackage(root, each));
    const versions = new Set(read.map((each) => each.version));
    if (versions.size > 1) throw new Error(`${name}'s packages (${packages.join(", ")}) are at different versions: ${[...versions].join(", ")}`);
    return { name, version: read[0].version, licence: licenceName(read[0].license) };
  });
  const font = readPackage(root, "@fontsource/vt323");
  return [...libraries, { name: "VT323", version: null, licence: licenceName(font.license) }, { name: "gero", version: GERO_VERSION, licence: "MIT" }];
}

/** Every fact, for a build run now from `root`. */
export function buildFacts(root: string, env: Env = process.env, git: () => string | null = () => gitHead(root)): BuildFacts {
  env.JELLY_BUILD_TIME ||= new Date().toISOString();
  return { commit: commitOf(env, git), time: env.JELLY_BUILD_TIME, credits: readCredits(root) };
}

/** The `define` the configs pass to Vite: app/core/build.ts reads it. */
export const buildDefine = (root: string) => ({ __JELLY_BUILD__: JSON.stringify(buildFacts(root)) });
