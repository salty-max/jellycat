import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { GERO_VERSION } from "../app/lab/gero";
import { buildFacts, commitOf, gitHead, readCredits } from "./build-facts";

const ROOT = resolve(__dirname, "..");
const SHA = "d74a2b3c0ffee0123456789abcdef0123456789a";
const installed = (name: string) => JSON.parse(readFileSync(join(ROOT, "node_modules", name, "package.json"), "utf8")) as { version: string };

describe("the commit", () => {
  const git = () => "1234567fedcba\n";
  test("is Vercel's first, then GitHub's, then git's, cut to seven", () => {
    expect(commitOf({ VERCEL_GIT_COMMIT_SHA: SHA, GITHUB_SHA: "f".repeat(40) }, git)).toBe("d74a2b3");
    expect(commitOf({ GITHUB_SHA: SHA }, git)).toBe("d74a2b3");
    expect(commitOf({}, git)).toBe("1234567");
  });

  test("is `-` with no variable and no git", () => {
    expect(commitOf({}, () => null)).toBe("-");
    expect(commitOf({ VERCEL_GIT_COMMIT_SHA: "", GITHUB_SHA: "" }, () => null)).toBe("-");
  });

  test("git's is this checkout's", () => {
    expect(gitHead(ROOT)).toMatch(/^[0-9a-f]{40}\n$/);
  });
});

describe("the credits", () => {
  const credits = readCredits(ROOT);

  test("are what the browser runs, each version from node_modules", () => {
    expect(credits).toEqual([
      { name: "React", version: installed("react").version, licence: "MIT" },
      { name: "React Router", version: installed("react-router").version, licence: "MIT" },
      { name: "Base UI", version: installed("@base-ui/react").version, licence: "MIT" },
      { name: "zustand", version: installed("zustand").version, licence: "MIT" },
      { name: "VT323", version: null, licence: "SIL Open Font License 1.1" },
      { name: "gero", version: GERO_VERSION, licence: "MIT" },
    ]);
    expect(installed("react-dom").version).toBe(installed("react").version);
  });

  test("leave out what runs only at build", () => {
    const names = credits.map((credit) => credit.name.toLowerCase());
    expect(names.some((name) => name.includes("isbot") || name.includes("node"))).toBe(false);
  });
});

test("one build's time is kept for the rest of it", () => {
  const env: Record<string, string | undefined> = { GITHUB_SHA: SHA };
  const first = buildFacts(ROOT, env, () => null);
  expect(first.commit).toBe("d74a2b3");
  expect(Date.parse(first.time!)).not.toBeNaN();
  expect(buildFacts(ROOT, env, () => null).time).toBe(first.time);
});
