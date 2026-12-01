// Writes mockups/phase-3.html: the icons from app/os/icons/grids.ts, the log's rows as read from GitHub on 1 Dec 2026
// (mock-rows.json beside it). Run from the repository's root: `node mockups/phase-3-src/build-mockup.mts`; `node
// mockups/phase-3-src/shoot.mjs` then shoots each frame at 1:1 into .cache/phase3/shots/.
import { readFileSync, writeFileSync } from "node:fs";
import { ICON_GRIDS, LARGE_ICON_GRIDS, GLYPH_GRIDS } from "../../app/os/icons/grids.ts";

type Grid = readonly string[];
const rows = JSON.parse(readFileSync(new URL("./mock-rows.json", import.meta.url), "utf8"));

function cells(grid: Grid, mark: string): string {
  let d = "";
  grid.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] === mark) d += `M${x} ${y}h1v1h-1z`;
  });
  return d;
}
/** A pixel icon: outline in currentColor, inside in --in (the tube's black by default). */
function px(grid: Grid, scale: number, cols: number, rowsN: number, cls = "", pad = 0): string {
  const w = cols * scale;
  const h = rowsN * scale;
  return `<svg class="px ${cls}" width="${w}" height="${h}" viewBox="0 ${-pad} ${cols} ${rowsN}" shape-rendering="crispEdges" aria-hidden="true"><path class="pi" d="${cells(grid, "o")}"/><path class="po" d="${cells(grid, "#")}"/></svg>`;
}
const small = (name: keyof typeof ICON_GRIDS | Grid, scale = 2, cls = "") =>
  px(typeof name === "string" ? ICON_GRIDS[name] : name, scale, 16, 16, cls);
const large = (name: keyof typeof LARGE_ICON_GRIDS | Grid, cls = "") => {
  const g = typeof name === "string" ? LARGE_ICON_GRIDS[name] : name;
  return px(g, 3, 24, 17, cls, 17 - g.length);
};
const glyph = (name: keyof typeof GLYPH_GRIDS) => px(GLYPH_GRIDS[name], 2, 8, 8, "gl");

// The game's proposed icon (Sectors): a disk's surface as a grid of sectors, a written path through it. Ours, drawn for this plan.
const SECTORS_LARGE: Grid = [
  "#####.#####.#####.#####.",
  "#####.#####.#####.#ooo#.",
  "#####.#####.#####.#ooo#.",
  "#####.#####.#####.#ooo#.",
  "#####.#####.#####.#####.",
  "........................",
  "#####.#####.#####.#####.",
  "#ooo#.#ooo#.#####.#ooo#.",
  "#ooo#.#ooo#.#####.#ooo#.",
  "#ooo#.#ooo#.#####.#ooo#.",
  "#####.#####.#####.#####.",
  "........................",
  "#####.#####.#####.#####.",
  "#ooo#.#ooo#.#####.#####.",
  "#ooo#.#ooo#.#####.#####.",
  "#ooo#.#ooo#.#####.#####.",
  "#####.#####.#####.#####.",
].map((r) => "." + r.slice(0, 23));
const SECTORS_SMALL: Grid = [
  "",
  "",
  "###.###.###.###.",
  "###.###.###.#o#.",
  "###.###.###.###.",
  "",
  "###.###.###.###.",
  "#o#.#o#.###.#o#.",
  "###.###.###.###.",
  "",
  "###.###.###.###.",
  "#o#.#o#.###.###.",
  "###.###.###.###.",
];

// The cat, the approved mark (branding/svg/mark-black.svg's path), drawn in currentColor.
const markSvg = readFileSync(new URL("../../branding/svg/mark-black.svg", import.meta.url), "utf8")
  .replace(/fill="#000000"/g, 'fill="currentColor"')
  .replace(/width="\d+" height="\d+"/, 'width="36" height="27" aria-hidden="true"');

const markPath = markSvg.match(/<path[^>]*\/>/)![0];
const markView = markSvg.match(/viewBox="([^"]+)"/)![1];
const cat = (w: number, h: number) => `<svg width="${w}" height="${h}" viewBox="${markView}" aria-hidden="true"><use href="#cat"/></svg>`;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// ---------- shared pieces ----------
function menubar(menus: string[]): string {
  return `<div class="mb"><span class="mt cat">${cat(36, 27)}</span>${menus.map((m) => `<span class="mt">${m}</span>`).join("")}<span class="mt end">EN</span><span class="mt">19:24</span></div>`;
}
function win(o: { title: string; x: number; y: number; w: number; h: number; act?: boolean; app?: string; body: string; info?: [string, string]; cls?: string }): string {
  return `<div class="win${o.act ? " act" : ""}${o.cls ? " " + o.cls : ""}"${o.app ? ` data-app="${o.app}"` : ""} style="left:${o.x}px;top:${o.y}px;width:${o.w}px;height:${o.h}px">
  <div class="bar"><span class="ttl">${o.title}</span><span class="boxes"><span>${glyph("min")}</span><span>${glyph("max")}</span><span>${glyph("x")}</span></span></div>
  <div class="body">${o.info ? `<div class="info"><span>${o.info[0]}</span><span>${o.info[1]}</span></div>` : ""}${o.body}</div>
  <span class="grip"></span>
</div>`;
}
type IconSpot = { label: string; icon: string; col: number; row: number; sel?: boolean };
function icons(frameW: number, spots: IconSpot[]): string {
  return spots
    .map(
      (s) =>
        `<div class="dic${s.sel ? " sel" : ""}" style="left:${frameW - 128 * (s.col + 1)}px;top:${44 + 112 * s.row}px"><span class="dbox">${s.icon}</span><span class="dl">${s.label}</span></div>`,
    )
    .join("");
}
function desktop(id: string, w: number, h: number, menus: string[], inner: string, iconSpots: IconSpot[] = []): string {
  return `<div class="dk dither" id="${id}" style="width:${w}px;height:${h}px">${menubar(menus)}${icons(w, iconSpots)}${inner}<div class="crt-d"></div></div>`;
}
const DESK_ICONS: IconSpot[] = [
  { label: "Jelly HD", icon: large("disk"), col: 0, row: 0 },
  { label: "Projects", icon: large("folder"), col: 0, row: 1 },
  { label: "Readme", icon: large("doc"), col: 0, row: 2 },
  { label: "Terminal", icon: large("term"), col: 0, row: 3 },
  { label: "Trash", icon: large("trash"), col: 0, row: 4 },
  { label: "Lab", icon: large("lab"), col: 1, row: 0 },
  { label: "Contact", icon: large("mail"), col: 1, row: 1 },
  { label: "Sectors", icon: large(SECTORS_LARGE), col: 1, row: 2 },
];

// ---------- 1. the Log window ----------
type Row = { date: string; repo: string; kind: "commits" | "release"; count?: number; tag?: string; subject?: string; oid?: string };
const fmtDay = (iso: string) => {
  const d = new Date(iso + "T12:00:00Z");
  return d.toUTCString().slice(0, 16).replace(/^(\w+), (\d+) (\w+) (\d+)/, (_m, wd, dd, mo, yy) => `${wd} ${mo} ${dd} ${yy}`);
};
const top: Row[] = rows.top;
function logRows(list: Row[], max: number): string {
  let out = "";
  let day = "";
  let n = 0;
  for (const r of list) {
    if (n >= max) break;
    if (r.date !== day) {
      day = r.date;
      out += `<div class="lday">${fmtDay(r.date)}</div>`;
    }
    out +=
      r.kind === "commits"
        ? `<div class="lent"><div class="lhead"><span class="lname">${r.repo}</span><span class="dim">${r.count} ${r.count === 1 ? "commit" : "commits"}</span></div><div class="lsub" lang="en">${esc(r.subject!)}</div></div>`
        : `<div class="lent"><div class="lhead"><span class="lname">${r.repo}</span><span class="dim">release</span><span>${r.tag}</span></div></div>`;
    n++;
  }
  return out;
}
const logWindow = win({
  title: "Log",
  x: 18,
  y: 64,
  w: 720,
  h: 596,
  act: true,
  info: [`${rows.total} entries`, "GitHub, 1 Dec 2026"],
  body: `<div class="scrollv"><div class="logl">${logRows(top, 16)}</div></div>`,
});

// ---------- 2. the Terminal: git log in a project, and the shell's hidden commands ----------
const yonder: Row[] = rows.yonder;
const gitlog = yonder
  .map((r) =>
    r.kind === "release"
      ? `<p>${r.date}  <span class="cmdl">${r.tag}</span></p>`
      : `<p>${r.date}  <span class="dim">${String(r.count).padStart(2, " ")} commits</span>  <span lang="en">${esc(r.subject!)}</span></p>`,
  )
  .join("");
const prompt = (path: string, cmd: string) => `<p>guest@jellycat:${path}$ ${cmd}</p>`;
const term1 = win({
  title: "Terminal",
  app: "terminal",
  x: 18,
  y: 64,
  w: 980,
  h: 596,
  act: true,
  body: `<div class="sh">${prompt("~", "cd projects/addons/yonder")}${prompt("~/projects/addons/yonder", "git log")}${gitlog}${prompt("~/projects/addons/yonder", '<span class="cur"></span>')}</div><div class="shbar"><span>[jellycat] 0:jsh*</span><span>~/projects/addons/yonder  19:41</span></div>`,
});
const DMESG: [string, string][] = [
  ["Memory", "at least 16 GB"],
  ["Processors", "at least 8"],
  ["Screen", "1280 x 800"],
  ["Clock", "Tue Dec 01 2026 19:37:02"],
  ["Jelly HD", "files 22, directories 25"],
  ["Projects", "19: web 4, addons 11, engines 1, tools 3"],
  ["Lab", "gero 0.5.5"],
];
const term2 = win({
  title: "Terminal",
  app: "terminal",
  x: 18,
  y: 64,
  w: 760,
  h: 596,
  act: true,
  body: `<div class="sh">${prompt("~", "dmesg")}<p>Jelly-OS 1.0 tty1</p>${DMESG.map(([k, v]) => `<p><span class="dim">${k.padEnd(12, " ")}</span>${v}</p>`).join("")}${prompt("~", "uname -v")}<p>d74a2b3 Tue Dec 01 2026 19:21:13</p>${prompt("~", "uptime")}<p>19:41:07 up 4 min, 1 user</p>${prompt("~", '<span class="cur"></span>')}</div><div class="shbar"><span>[jellycat] 0:jsh*</span><span>~  19:41</span></div>`,
});

// ---------- 3. the three game concepts ----------
const inv = (s: string) => `<b class="iv">${s}</b>`;
const dimS = (s: string) => `<i class="dm">${s}</i>`;
// Sectors: disk 3, an 8x5 surface: "#" a bad sector, the rest free; PATH the sectors written so far, in order, the last the head.
// A sector is 3 characters with 1 between, a row of sectors every other text row; the stroke joins written neighbours.
const BAD = ["........", ".##...#.", "........", ".#...#..", "........"];
const PATH: [number, number][] = [[4, 4], [3, 4], [2, 4], [2, 3], [2, 2], [1, 2], [0, 2], [0, 1], [0, 0], [1, 0], [2, 0], [3, 0], [4, 0]];
const COLS = 8, ROWS = 5, W = COLS * 4 - 1, Hh = ROWS * 2 - 1;
type Ch = { c: string; a: 0 | 1 | 2 | 3 };
const m: Ch[][] = Array.from({ length: Hh }, () => Array.from({ length: W }, () => ({ c: " ", a: 0 as 0 })));
const put = (x: number, y: number, txt: string, a: Ch["a"]) => txt.split("").forEach((c, i) => (m[y][x + i] = { c, a }));
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) put(c * 4, r * 2, BAD[r][c] === "#" ? "###" : "[ ]", BAD[r][c] === "#" ? 2 : 0);
PATH.forEach(([c, r], i) => {
  const head = i === PATH.length - 1;
  put(c * 4, r * 2, head ? "[@]" : "   ", head ? 0 : 1);
  const next = PATH[i + 1];
  if (!next) return;
  const [nc, nr] = next;
  if (nr === r) m[r * 2][Math.min(c, nc) * 4 + 3] = { c: " ", a: 1 };
  else m[Math.min(r, nr) * 2 + 1][c * 4 + 1] = { c: " ", a: 1 };
});
const CLS = ["", "iv", "dm", "ivd"];
const line = (row: Ch[]) => {
  let out = "", run = "", a = -1;
  const flush = () => { if (run) out += a ? `<b class="${CLS[a]}">${esc(run)}</b>` : esc(run); run = ""; };
  for (const ch of row) { if (ch.a !== a) { flush(); a = ch.a; } run += ch.c; }
  flush();
  return `<p>${out}</p>`;
};
const sectorsScreen = m.map(line).join("");
const sectorsWin = win({
  title: "Sectors",
  x: 16,
  y: 16,
  w: 520,
  h: 500,
  act: true,
  info: ["Disk 3 of 12", "13 of 35 written"],
  body: `<div class="scr">${sectorsScreen}</div><div class="row"><button class="pick">Disk 3 ${small(["", "", "", "", "", "", "######", ".####.", "..##.."], 2, "arr")}</button><span class="sp"></span><button>Undo</button><button class="dflt">Start over</button></div>`,
});
// Afterglow: level 4, a 6x4 board; the pattern fading (full, then the dim tone).
const GLOW = ["..F...", "D...F.", "..D..D", ".F...."];
const cell = (c: string) => (c === "F" ? inv("[ ]") : c === "D" ? `<b class="ivd">[ ]</b>` : dimS("[ ]"));
const glowScreen = GLOW.map((r) => `<p>${r.split("").map(cell).join("  ")}</p>`).join("<p>&nbsp;</p>");
const glowWin = win({
  title: "Afterglow",
  x: 16,
  y: 16,
  w: 520,
  h: 560,
  act: true,
  info: ["Level 4", "6 cells"],
  body: `<div class="scr center">${glowScreen}</div><div class="status">Watch the cells.</div><div class="row"><span class="sp"></span><button class="dflt" disabled>Check</button></div>`,
});
// Raster: the trace scrolling up, the band drifting, the beam's dot on the last line.
const BAND = [9, 9, 10, 11, 11, 12, 12, 12, 11, 10, 10, 9];
const bandW = [12, 12, 12, 11, 11, 11, 10, 10, 10, 10, 9, 9];
const rasterScreen = BAND.map((x, i) => {
  const w = bandW[i];
  const isLast = i === BAND.length - 1;
  const dot = 13;
  if (!isLast) return `<p>${" ".repeat(x)}<b class="ivd">${" ".repeat(w)}</b></p>`;
  return `<p>${" ".repeat(x)}<b class="ivd">${" ".repeat(dot - x)}</b><b class="iv"> </b><b class="ivd">${" ".repeat(x + w - dot - 1)}</b></p>`;
}).join("");
const rasterWin = win({
  title: "Raster",
  x: 16,
  y: 16,
  w: 520,
  h: 560,
  act: true,
  info: ["214 lines", "best 214"],
  body: `<div class="scr">${rasterScreen}</div><div class="row"><span class="sp"></span><button class="dflt">Pause</button></div>`,
});
const gameFrame = (id: string, w: string) => `<div class="gk dither" id="${id}">${w}<div class="crt-d"></div></div>`;

// ---------- 4. About with its credits ----------
const CREDITS: [string, string][] = [
  ["React 19.3.1", "MIT"],
  ["React Router 8.5.1", "MIT"],
  ["Base UI 1.9.0", "MIT"],
  ["zustand 5.1.0", "MIT"],
  ["VT323", "SIL Open Font License 1.1"],
  ["gero 0.5.5", "MIT"],
];
const about = `<div class="alert" style="left:212px;top:120px;width:600px">
  <div class="amsg"><button class="acat" aria-label="Credits">${cat(72, 54)}</button>
  <div><p>Jelly-OS 1.0</p><p class="idim">Jellycat Studio</p></div></div>
  <div class="credits"><p class="idim">Built with</p>${CREDITS.map(([k, v]) => `<p><span>${k}</span><span class="idim">${v}</span></p>`).join("")}</div>
  <div class="row"><span class="sp"></span><button class="dflt">OK</button></div>
</div>`;

// ---------- 5. the phone ----------
function phoneHeader(): string {
  return `<header class="phd"><span class="brand">${cat(40, 30)}<span>Jellycat Studio</span></span><span class="sw">Français</span><span class="cpb">${small("panel", 2, "pan")}</span></header>`;
}
const phoneLogRows = (() => {
  let out = "";
  let day = "";
  for (const r of top.slice(0, 6)) {
    if (r.date !== day) {
      day = r.date;
      out += `<p class="pday">${fmtDay(r.date)}</p>`;
    }
    out += `<div class="pent"><p><a class="u" href="#">${r.repo}</a> <span class="dim">${r.count} ${r.count === 1 ? "commit" : "commits"}</span></p><p lang="en">${esc(r.subject!)}</p></div>`;
  }
  return out;
})();
const phoneLog = `<div class="ph" id="p-log">${phoneHeader()}<div class="pwrap">
  <p>(elementary).</p>
  <section class="psec"><h2 class="fh inv">${small("doc", 2, "on-inv")}<span>Log</span><span class="n">GitHub, 1 Dec 2026</span></h2>${phoneLogRows}<p class="pmore dim">The latest 6 of 115 entries.</p></section>
  <section class="psec"><h2 class="fh inv">${small("lab", 2, "on-inv")}<span>Lab</span></h2></section>
</div><div class="crt-p"></div></div>`;
const phoneAbout = `<div class="ph" id="p-about">${phoneHeader()}<div class="pwrap"><p>Gero Lab</p></div>
  <footer class="pft"><span class="dim pv">Jelly-OS 1.0</span><a class="dim u">Legal notice</a></footer>
  <div class="bd"></div>
  <div class="sheet"><div class="stb inv"><h2>Jelly-OS 1.0</h2><span class="xb"><span>${glyph("x")}</span></span></div>
    <div class="sbody"><p>Jellycat Studio</p>
      <dl class="kv"><dt>Commit</dt><dd>d74a2b3</dd><dt>Date</dt><dd>Tue Dec 01 2026 19:21:13</dd></dl>
      <p class="dim" style="margin-top:12px">Built with</p>
      <dl class="kv2">${CREDITS.map(([k, v]) => `<dt>${k}</dt><dd class="dim">${v}</dd>`).join("")}</dl></div></div>
  <div class="crt-p"></div></div>`;


// ---------- 6. Bitmap (the paint app): a 128x96 1-bit bitmap drawn by the proposed tools, shown as one SVG path per row ----------
const BW = 128, BH = 96;
const bm = new Uint8Array(BW * BH);
type Pat = (x: number, y: number) => number;
const PATTERNS: [string, Pat][] = [
  ["Ink", () => 1],
  ["Paper", () => 0],
  ["Checks", (x, y) => ((x + y) % 2 === 0 ? 1 : 0)],
  ["Dots", (x, y) => (x % 2 === 0 && y % 2 === 0 ? 1 : 0)],
  ["Diagonal", (x, y) => ((x + y) % 4 === 0 ? 1 : 0)],
  ["Stripes", (_x, y) => (y % 4 === 0 ? 1 : 0)],
];
const pat = (name: string) => PATTERNS.find(([n]) => n === name)![1];
const set = (x: number, y: number, v: number) => { if (x >= 0 && y >= 0 && x < BW && y < BH) bm[y * BW + x] = v; };
const bline = (x0: number, y0: number, x1: number, y1: number, p: Pat) => {
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) { set(x0, y0, p(x0, y0)); if (x0 === x1 && y0 === y1) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; } }
};
const box = (x0: number, y0: number, x1: number, y1: number, p: Pat) => { bline(x0, y0, x1, y0, p); bline(x1, y0, x1, y1, p); bline(x1, y1, x0, y1, p); bline(x0, y1, x0, y0, p); };
// Flood fill of the paper region around (x, y) with a pattern (a scan of the region first, then the pattern laid on it).
const fillAt = (x: number, y: number, p: Pat) => {
  const region = new Uint8Array(BW * BH), stack = [[x, y]];
  while (stack.length) { const [cx, cy] = stack.pop()!; if (cx < 0 || cy < 0 || cx >= BW || cy >= BH) continue; const i = cy * BW + cx; if (region[i] || bm[i]) continue; region[i] = 1; stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]); }
  for (let i = 0; i < region.length; i++) if (region[i]) bm[i] = p(i % BW, Math.floor(i / BW));
};
box(6, 6, 58, 40, pat("Ink")); fillAt(30, 20, pat("Checks"));
box(68, 10, 120, 46, pat("Ink")); fillAt(90, 30, pat("Diagonal"));
box(20, 50, 52, 84, pat("Ink")); fillAt(30, 70, pat("Dots"));
bline(6, 90, 122, 56, pat("Ink"));
let px0 = 62, py0 = 74;
for (let x = 62; x <= 122; x++) { const y = Math.round(74 + 7 * Math.sin((x - 62) / 6)); bline(px0, py0, x, y, pat("Ink")); px0 = x; py0 = y; }
const rowPaths = () => {
  let out = "";
  for (let y = 0; y < BH; y++) { let d = "", x = 0; while (x < BW) { if (bm[y * BW + x]) { const x0 = x; while (x < BW && bm[y * BW + x]) x++; d += `M${x0} ${y}h${x - x0}v1h${x0 - x}z`; } else x++; } out += `<path d="${d}"/>`; }
  return out;
};
const swatch = (name: string, p: Pat, on: boolean) => {
  let d = "";
  for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) if (p(x, y)) d += `M${x} ${y}h1v1h-1z`;
  return `<button class="sw${on ? " on" : ""}" role="radio" aria-checked="${on}" aria-label="${name}"><svg width="48" height="24" viewBox="0 0 16 8" shape-rendering="crispEdges" aria-hidden="true"><rect width="16" height="8" class="swp"/><path d="${d}" class="swi"/></svg></button>`;
};
const TOOLS = ["Pencil", "Eraser", "Line", "Box", "Fill"];
const bitmapWin = win({
  title: "Bitmap",
  x: 18,
  y: 60,
  w: 704,
  h: 510,
  act: true,
  info: ["Fill, Diagonal", "x 90, y 30"],
  body: `<div class="bmx"><div class="tools" role="radiogroup" aria-label="Tools">${TOOLS.map((t) => `<button role="radio" aria-checked="${t === "Fill"}" class="${t === "Fill" ? "on" : ""}">${t}</button>`).join("")}<div class="pats" role="radiogroup" aria-label="Patterns">${PATTERNS.map(([n, p]) => swatch(n, p, n === "Diagonal")).join("")}</div></div>
<div class="surf"><svg width="512" height="384" viewBox="0 0 128 96" shape-rendering="crispEdges" role="application" aria-label="Drawing, 128 by 96" tabindex="0">${rowPaths()}<rect x="90" y="30" width="1" height="1" class="cur"/></svg></div></div>`,
});
const BITMAP_LARGE: Grid = [
  "########################",
  "#oooooooooooooooooooooo#",
  "#o####################o#",
  "#o#oooooooooooooooooo#o#",
  "#o#o#o#o#ooooooooo##o#o#",
  "#o#oo#o#oooooooo##oo#o#",
  "#o#o#o#o#ooooo##oooo#o#",
  "#o#oo#o#oooo##oooooo#o#",
  "#o#o#o#o#o##oooooooo#o#",
  "#o#oooooo##ooooooooo#o#",
  "#o#oooo##ooooooooooo#o#",
  "#o#oo##oooooooooooooo#o#",
  "#o####################o#",
  "#oooooooooooooooooooooo#",
  "########################",
].map((r) => r.padEnd(24, ".").slice(0, 24));
const BITMAP_SMALL: Grid = [
  "",
  "",
  "################",
  "#oooooooooooooo#",
  "#o############o#",
  "#o#o#o#ooo##oo#o".slice(0, 16),
  "#o##o#oo##ooo#o#",
  "#o#o#o##ooooo#o#",
  "#o###ooooooooo#o".slice(0, 16),
  "#o############o#",
  "#oooooooooooooo#",
  "################",
];

// ---------- the page ----------
const css = readFileSync(new URL("./mockup.css", import.meta.url), "utf8");
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>phase 3</title>
<link href="https://fonts.googleapis.com/css2?family=VT323&display=swap" rel="stylesheet">
<!--
Phase 3's mockup (docs/phase-3.md): static frames at 1:1, no behaviour, on the green phosphor.
- The log's rows are the 19 projects' repositories as GitHub's API gave them on 1 Dec 2026, shaped by the plan's rule (a line per
  repository per day with a feat or fix commit: the day's count and its newest feat or fix subject; releases with a version tag).
  The subjects are the repositories' own words, in English (lang="en"). 115 entries is the count over the 30 days to 30 Nov.
- dmesg's values for the visitor's machine are what Chrome reported on the machine that drew the mockup; uname -v's commit is main's
  (d74a2b3) and its time the build this mockup was checked against; uptime's is made up for the frame, as a clock is.
- The credits are what the browser runs, at the versions installed on 1 Dec 2026 (React for react and react-dom), VT323's
  licence and gero's; isbot and @react-router/node run only at build.
- Bitmap (the paint app) is a proposal added after the user's answers: its name, tools, patterns, layout and icon are this plan's;
  the drawing is made by its own tools' algorithms (lines, boxes, a flood fill with a pattern) on a 128x96 bitmap.
- The three games are proposals: their names, boards and words are this plan's, our own, from no existing game.
  Afterglow's and Raster's best is kept while the window is open, nothing saved.
- Icons: app/os/icons/grids.ts's; the game's icon (a disk's surface, a written path through it) is drawn for this plan.
-->
<style>${css}</style></head><body>
<svg width="0" height="0" style="position:absolute"><symbol id="cat">${markPath}</symbol></svg>
<h1>Phase 3 mockup</h1>
<p class="lead">Static frames at 1:1 for docs/phase-3.md. Green phosphor, English; the French follows the glossary in each task.</p>
<div class="frames">
<figure><figcaption>#d-log: the Log window (Jelly HD, no icon), and the desktop's eighth icon, the game's, second column</figcaption>
${desktop("d-log", 1024, 680, ["File", "Edit", "Special", "Window"], logWindow, DESK_ICONS)}</figure>
<figure><figcaption>#d-gitlog: <code>git log</code> in a project's directory (elsewhere, every project's lines, with a name column)</figcaption>
${desktop("d-gitlog", 1024, 680, ["File", "Edit", "Special", "Window"], term1)}</figure>
<figure><figcaption>#d-dmesg: hidden commands: <code>dmesg</code>, <code>uname -v</code>, <code>uptime</code></figcaption>
${desktop("d-dmesg", 1024, 680, ["File", "Edit", "Special", "Window"], term2, DESK_ICONS)}</figure>
<figure><figcaption>#d-about: About, its cat pressed: the credits</figcaption>
${desktop("d-about", 1024, 680, ["File", "Special"], about, DESK_ICONS)}</figure>
<figure><figcaption>#g-sectors: A. Sectors (recommended): write every free sector in one stroke</figcaption>${gameFrame("g-sectors", sectorsWin)}</figure>
<figure><figcaption>#g-afterglow: B. Afterglow: the pattern as it fades, then mark it</figcaption>${gameFrame("g-afterglow", glowWin)}</figure>
<figure><figcaption>#g-raster: C. Raster: keep the beam's dot on the trace</figcaption>${gameFrame("g-raster", rasterWin)}</figure>
<figure><figcaption>#p-log: the phone's home, the Log section after the Readme</figcaption>${phoneLog}</figure>
<figure><figcaption>#p-about: the phone's footer, Jelly-OS 1.0 pressed</figcaption>${phoneAbout}</figure>
<figure><figcaption>#d-bitmap: Bitmap, the paint app (proposed): its tools and patterns in one column, a drawing made by them; one SVG path per row of a 128x96 bitmap at 4x</figcaption>
${desktop("d-bitmap", 1024, 680, ["File", "Edit", "Special", "Window"], bitmapWin, DESK_ICONS)}</figure>
<figure><figcaption>The game's icon at 2x (16x16) and 3x (24 across)</figcaption><div class="iconsheet">${small(SECTORS_SMALL, 2)}${large(SECTORS_LARGE)}${small(SECTORS_SMALL, 2, "on-paper")}${large(SECTORS_LARGE, "on-paper")}</div></figure>
<figure><figcaption>Bitmap's icon (proposed), for Jelly HD: at 2x (16x16) and 3x (24 across)</figcaption><div class="iconsheet" id="bitmap-icons">${small(BITMAP_SMALL, 2)}${large(BITMAP_LARGE)}${small(BITMAP_SMALL, 2, "on-paper")}${large(BITMAP_LARGE, "on-paper")}</div></figure>
</div></body></html>
`;
writeFileSync(new URL("../../mockups/phase-3.html", import.meta.url), html);
console.log("wrote mockups/phase-3.html", html.length);
