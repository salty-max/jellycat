// The build as a French visitor gets it, for Lighthouse's French runs (lighthouserc*.fr.json): a copy of build/client with every file
// under _fr/ laid at its English path (what vercel.json's routes do at the edge), so Lighthouse's own static server, the English
// runs' (which compresses as Vercel does), serves the French at each page's address and the scores compare.
import { cp, readdir, rename, rm } from "node:fs/promises";
import { join } from "node:path";

const FROM = "build/client";
const TO = ".cache/lighthouse-fr-dist";

await rm(TO, { recursive: true, force: true });
await cp(FROM, TO, { recursive: true });
const french = join(TO, "_fr");
for (const file of await readdir(french, { recursive: true, withFileTypes: true })) {
  if (!file.isFile()) continue;
  const from = join(file.parentPath, file.name);
  await rename(from, join(TO, from.slice(french.length + 1)));
}
await rm(french, { recursive: true });
console.log(`${TO}: build/client with the French at the English paths`);
