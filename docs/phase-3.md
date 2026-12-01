# Phase 3: extras

Phase 3 of [plan.md](plan.md): "A log fed from GitHub, gtx-16 carts if it gets a web build, a small original game, hidden things to
find." This file plans it: what each extra would be, where its words come from, the options with a recommendation, the tasks and
their waves, and the questions the user answered before anything was built. The user answered them on 1 Dec 2026, every one as
recommended ([the answers](#the-users-answers)). After them the user added a paint app ("We should add Paint too"):
[§5](#5-a-paint-app), whose questions, 14 to 19, the user answered the same day, as recommended. Once Phase 3 is on `main`, its decisions move into [plan.md](plan.md) and
[design.md](design.md) and this file stays as the record, as [phase-2.md](phase-2.md) does.

The mockup is [`mockups/phase-3.html`](../mockups/phase-3.html), static frames at 1:1 on the green phosphor: the Log window and the
desktop's eighth icon (`#d-log`), `git log` in the Terminal (`#d-gitlog`), the hidden commands (`#d-dmesg`), About's credits
(`#d-about`), the three game concepts (`#g-sectors`, `#g-afterglow`, `#g-raster`), the phone's Log section (`#p-log`) and its About
sheet (`#p-about`), and Bitmap, the paint app (`#d-bitmap`, its icon `#bitmap-icons`). The script that draws it is
`mockups/phase-3-src/build-mockup.mts` (`node mockups/phase-3-src/build-mockup.mts`; `shoot.mjs` beside it shoots each frame at 1:1
into `.cache/phase3/shots/`), and Bitmap's measurements are `mockups/phase-3-bench/` (`node mockups/phase-3-bench/run.mjs`, its
output in `result.txt`). Its log rows are real: the 19 projects'
repositories as GitHub's API gave them on 1 Dec 2026, shaped by the rule below.

Everything said here about GitHub, gtx-16 and gero was read on 1 Dec 2026: GitHub's API for the 19 repositories, gtx-16 at
`origin/main` `ab92685`, gero at `93ae88d` (release v0.5.5, the Lab's pin), and the site at `main` `d74a2b3`.

## Where things stand

- **The 19 projects' repositories are public**, each named after its slug (`app/core/projects.ts`, `github()`). From 1 to 30 Nov 2026
  their default branches took 891 commits (885 by salty-max, 6 by `github-actions[bot]`): 336 `feat`, 248 `chore`, 170 `fix`, 53
  `docs`, the rest `test`, `refactor`, `revert`, `perf`, `ci`, `style`, `build` and 38 without a type. Many are mechanical: `chore:
  the game's data at wow-data's pins`, `chore: the kit at <sha>`, `chore: the game's builds moved`. 34 releases: 29 with a version tag
  (`v0.16.0`) and 5 of wow-data's database tags (`db-78a7887ceca1`). Three repositories had no commit in November: farseer, lucarne
  and gero.
- **GitHub's public events feed can't make the log.** A `PushEvent` there now carries `before` and `head` and no list of commits, so
  each push would cost another call. The log reads each repository's history instead.
- **GitHub's GraphQL API needs a token; its REST API allows 60 requests an hour without one**, per IP address. The REST way is about
  41 requests a build (a page of commits for each repository, four for hundo, and each one's releases), so one build fits in an hour and a
  second from the same address doesn't; Vercel's build machines' addresses aren't ours to count on. GraphQL with a token is one
  request per repository and page of history (about 22 a build), out of 5,000 an hour.
- **GraphQL's `messageHeadline` cuts a subject at about 70 characters with `…`** (a character VT323 may lack); the first line of
  `message` is the whole subject.
- **gero.wasm can host a game.** The pinned v0.5.5 module exports `gero_vm_peek`, `gero_vm_poke` and `gero_vm_raise_irq` besides what
  the Lab binds (`app/lab/module.ts` binds none of the three today). Gero pins a name to an address with `@addr $FE00` and
  `@volatile` (gero's `docs/lang.md` §3.7.1) and has `mem.peek` and `mem.poke`; the VM's map leaves `$8000..$BDFF` (region A) and
  the IO page `$FE00..$FFFF` to the host, plain RAM when no device claims them (`docs/isa.md`). Probed in Node 26 with the pinned
  module: a Gero program reading a key register and redrawing a 40 by 18 text screen a byte at a time compiled in 8 ms to a
  5,194-byte image and ran at about 45 million instructions a second, about 1 ms a frame.
- **The desktop has room for one more icon.** Icons stand on 128x112 cells from the top-right corner. The smallest desktop (768x520)
  has four rows: today Jelly HD, Projects, Readme and Trash in the right column, Terminal, Lab and Contact in the next. An eighth
  icon fills that column; a ninth takes a third, 384px of the 768, and squeezes the Readme the desktop opens with. Where the rows
  hold exactly seven (a desktop 784 to 895px tall, under the menu bar) all seven stand in one column today; an eighth makes two
  there, and the Readme's room shrinks by 128px.
- **The shell lists commands in `help` by hand** (`app/core/shell-text.ts`) and completes every name in its table
  (`app/core/complete.ts`), so `more` and `exit` already work unlisted.

## 1. The GitHub log

### What it shows

One line per repository per day that had a `feat` or `fix` commit on its default branch: the day, the repository, how many
commits it took that day (all of them, chores included), and the subject of its newest `feat` or `fix`. A release with a version tag
(`v` and a digit) is a line of its own: the day, the repository, the tag. The last 30 days, newest first; days are Paris days.

On November's history that is 115 lines (86 days of work, 29 releases) from 16 of the 19 repositories. Chore-only days drop out
(the daily data pulls, the kit and harness syncs), and so do wow-data's database tags. The alternatives are in Q1: releases alone
(29 lines, and the web apps, the tools and primer never show, having no releases), or every commit (891 lines a month, 370 of them
hundo's).

Which repositories: the 19 projects', read from `projects.ts`, so a project added there joins the log. Not this site's own
repository: it isn't a project on the site.

### Where it lives

- **Desktop:** a `Log` window (`Journal`), from Jelly HD (an Application, the doc icon), with no desktop icon (Q9). Its info
  line: the count and the source with its date (`115 entries`, `GitHub, 1 Dec 2026`; `115 entrées`, `GitHub, 1 déc. 2026`). The body
  lists the days, each a dim heading over a dotted rule, and under it each line: the repository's name (a button that opens the
  project's Info window, as a name in `ls` does), the count in the dim ink, then the subject on its own line, indented, wrapping. A
  release: the name, `release` dim, the tag. The 1-bit scroll bar; Esc closes; the text is a tab stop. 700x520, the size of a project's
  Readme.
- **Terminal:** `git log`, listed in `help`. In a project's directory, that project's lines: `2026-11-13  13 commits  feat: book size
  and paper look, colours read when a piece is built`, a release as `2026-11-14  v0.16.0`; anywhere else, every project's, with the
  name after the date (a project link). The day is ISO, as `git log --date=short` prints it, the same in both languages. `git` with
  anything else: `usage: git log`.
- **Phone:** a `Log` section on the home page, after the Readme and before Lab (first in `app/os/phone/home-sections.ts`), its title
  bar drawn as the others (the doc icon inverted, `Log`, and `GitHub, 1 Dec 2026` at the right), then the latest 6 lines: the day
  dim over a dotted rule, the repository's name (a link to its page) and the count, the subject under it; then `The latest 6 of 115
  entries.` (dim). No page of its own (Q4).

### Its words

The repositories' own: their names, tags and commit subjects, exactly as the first line of each commit message has them. The
subjects are English, and stay so on a French page, marked `lang="en"`, as gero's output is in the Lab (Q2); the i18n sweep, which allows
that one exception, gains this one. Our own words around them are few and in both languages: `Log`, `entries`, `commit`,
`commits`, `release`, the dates in the page's language (`Mon Nov 30 2026`, `lun. 30 nov. 2026`, as `date` prints a day). A subject
holding a character VT323 doesn't draw (`app/i18n/drawn.ts`) keeps its line without the subject, the count alone: a word is never
altered. Hundo's subjects name the games its guides cover (`pokemon-yellow`, `kingdom-hearts-final-mix`, `lordran`). The project's
rules ban some names outright (Fallout, Vault-Tec, RobCo, Pip-Boy), and the log refreshes every day with nobody reading it first, so
`app/core/log.ts` holds a list of those names and a subject holding one keeps its line without the subject, as an undrawn character
does. Whether other games' names may show at all is the user's call (Q13).

The French of our words, for K2 to confirm in the glossary's style: `Journal`, `entrées`, `commit` and `commits` (as French
developers write them), `version` for a release, `Les 6 dernières des 115 entrées.`, `usage : git log`.

No relative time (`2 days ago`): the page is built once a day and read later, so every date is absolute, and the info line says
when GitHub was read.

### At build or in the browser

| | At build, refreshed daily (recommended) | At build, on pushes only | In the browser |
| --- | --- | --- | --- |
| Freshness | the day's build; a quiet day still moves | as old as the site's last push | live |
| Visitor's data to GitHub | none | none | each visitor's IP and browser, to a US company: a line in the privacy notice |
| CSP | unchanged | unchanged | `connect-src https://api.github.com` |
| Rate limit | one token, about 22 requests a build | the same | 60 an hour per visitor's address, unauthenticated |
| First paint, CLS, LCP | in the HTML; nothing moves | the same | a fetch after load; the phone's section would shift or wait |
| Crawlers, i18n checks | read it | read it | see nothing; the words checks can't hold it |
| Needs | a token in Vercel, a deploy hook, a scheduled workflow (U1) | a token in Vercel | nothing new |

The recommendation, in detail:

- `scripts/github-log.mjs`, run by `pnpm log` before `dev`, `build` and `check` as `pnpm gero` is: one GraphQL query per
  repository and page (its default branch's history since 30 days ago, each commit's `oid`, `committedDate` and `message`; its
  releases), with `GITHUB_TOKEN`; it writes `.cache/log/log.json`, shaped by `app/core/log.ts` (the rule above, pure and tested), and
  the app imports it (gitignored, like `public/gero/`). A `5xx` or a dropped connection is tried three times, as gero's assets are;
  a refusal, a missing token on CI or Vercel, or a repository GitHub doesn't know fails the build, naming it. Vercel then keeps
  serving the last deployment.
- Without a token outside CI and Vercel (a local `pnpm dev`), the log is a committed fixture, `app/core/log.fixture.json` (a dozen of
  1 Dec 2026's lines), and the info line says so: `fixture, not GitHub` (`exemple, pas GitHub`).
- CI: `ci.yml` passes the workflow's own `GITHUB_TOKEN`, which reads public repositories (to verify in K1; else the same token as
  Vercel's, as a repository secret).
- Vercel: a fine-grained personal access token, "public repositories (read-only)" and no permission, as `GITHUB_TOKEN` for Production
  and for every Preview branch (U1): once K1 is on `main`, a preview without it would fail its build.
- The daily build: `.github/workflows/refresh.yml`, on a schedule once a day (and by hand), posts to a Vercel deploy hook for `main`
  held in the secret `VERCEL_DEPLOY_HOOK` (U1), which rebuilds the last commit with the day's log. It skips when the secret is
  missing. GitHub pauses a public repository's schedules after 60 days without activity; a push wakes them.
- The window's data is its own chunk (the JSON imported by the window, about 20 KB raw), fetched when the Log first opens; `git log`
  imports the same chunk the first time. The phone's 6 lines come with the home page's loader data at build (about 1.5 KB).

A variant, not recommended: a scheduled workflow commits the shaped JSON to the repository each day (wow-data's way), so builds
need no token. It puts a commit a day on `main`, each running CI's e2e and Lighthouse.

### Budgets, privacy, storage

Nothing at load on the desktop (the window is a chunk). On the phone the section is in the prerendered HTML, below the fold: CLS
stays 0, LCP stays the `h1`. CSP unchanged. No visitor data leaves for GitHub; nothing stored; the legal notice unchanged.

### Tests

Unit: the shaping on the fixture (a day per repository, the newest `feat` or `fix`, the count with chores, version tags only,
the 30 days, Paris days, newest first, a subject with an undrawn character, a day with no `feat` or `fix`); the script with a mocked
`fetch` (the token header, pagination, a 401, a 403 or 429 for the rate limit, a 5xx retried, an unknown repository). Stories: the
window and the section under each phosphor and in French, with axe. e2e on the built site (live data in CI, so they check shape,
not lines): the window from Jelly HD and by keyboard, every name one of the 19, the dates in the page's language, `lang="en"` on
subjects and nowhere else, a name opening its Info window; `git log` in a project and at `~`; the phone's section in the aria tree;
the i18n sweep. Lighthouse as before.

## 2. gtx-16 carts

What gtx-16 is today (salty-max/gtx-16, read on 1 Dec 2026):

- **No web build.** `build.zig` builds the CLI, the headless tests and an SDL3 window host (`zig build window`, `zig build play`,
  "needs SDL3"); its `cross` step compiles the CLI for Linux, macOS and Windows. No `wasm32` target and no web host. The spec plans
  one: §8.5, Web export, "the gtx-16 runtime compiled to WebAssembly plus the cart's `.gtx` bytes" with "a host page: canvas, audio
  context, keyboard and gamepad wiring", and §16, "a separate canvas host on the web".
- **The repository is private** and has no release. Its last push was 24 Sep 2026; 31 branches on origin, the newest
  `feat/pcm-samples` (25 Sep), not merged.
- **One cart**: `examples/bands.gtx.txt`, "Scrolling colour bands", kept, its comment says, because "it needs nothing but memory".
- **Its README is stale**: "Nothing in this repo runs yet", where `main` has the console's cart codec, compiler, machine, audio
  engine and the window host (see Findings).

What carts on the site would need, in gtx-16: the runtime built for `wasm32-freestanding` without SDL, the web host its spec
describes, carts beyond the example, and the repository public (the site would otherwise ship a private repository's code, its
Source `-`). In jellycat: a window running a second module with its own pin and hash, as gero's; and the screen is pixels (160x120,
16 colours), which only a canvas draws, against "nothing on screen is drawn into a canvas". A cart could be argued to be "the work
shown as it is", as the screenshots are, but that is the user's call, not this plan's.

Options (Q5): drop it from Phase 3 and write in plan.md when it comes back (recommended); a task in gtx-16's own repository for its
web host first, outside this plan, with carts in a later phase; drop it for good.

## 3. A small original game

### What holds it

- **Text in the DOM.** No canvas: the game's screen is characters in rows, in the phosphor, its dim tone and inverse video, as the
  shell draws. A board or a trace drawn in characters fits; a pixel game doesn't.
- **Our own.** The names, rules, boards, words and sounds are this plan's. No existing game's name, characters, art, levels or look.
  The names are working titles: G1 checks none is a known game's title before it lands.
- **No invented prose.** The game says system words (`Disk 3 of 12`, `Undo`) and nothing else: no story, no jokes.

### Three concepts

**A. Sectors** (`Secteurs`), recommended, `#g-sectors`. A puzzle on a disk's surface: a grid of sectors, a few of them bad (`###`,
dim). The head stands on one free sector; each move goes to a free neighbour (up, down, left, right) and writes it, and a written
sector can't be crossed again. Write every free sector in one stroke and the disk is done. The stroke is drawn in inverse video,
joined from sector to sector, the head at its end (`[@]`). Undo takes back a move, Start over the disk.
- 12 disks, from 5x4 to 9x6, each laid out by hand for this game, each with a stored solution a test plays. Every disk is open from
  the start (a picker, `Disk 3`): nothing locks, so nothing is saved.
- Keys: the arrows move, Backspace undoes, Enter on a done disk opens the next. Pointer and touch: a press on a free sector in line
  with the head runs it there when every sector between is free. No timer, no score.
- Words: the info line `Disk 3 of 12` and `13 of 35 written` (`Disque 3 sur 12`, `13 écrits sur 35`), `Undo`, `Start over`,
  `Disk written.` (`Annuler`, `Recommencer`, `Disque écrit.`).
- Without sight: after each move a polite status, `Row 1, column 5. Free: right, down.` (`Ligne 1, colonne 5. Libres : droite,
  bas.`), from the device's state registers, so it can be played by ear.

**B. Afterglow** (`Rémanence`), `#g-afterglow`. A memory game on the phosphor's persistence: on a 6x4 board a pattern lights in full
phosphor and fades through the dim tone to black over about 1.5 s, as a phosphor does; then mark the cells you saw (a click, a tap,
or the arrows and Space) and Check. Each level lights one more cell; a wrong cell ends the run and shows where they were. The score
is the level reached, the best kept while the window is open. Under reduced motion the pattern holds 2 s and goes, without the fade. One appearance a round, so nothing
flashes. Without sight it becomes a memory of spoken positions: playable, not the same game.

**C. Raster** (`Balayage`), `#g-raster`. A reflex game on the tube's own trace: the beam draws a line at a time and the screen
scrolls up; each line's trace, a dim band, drifts and narrows, and the beam's dot (a bright cell) must stay on it, steered with ← →,
the pointer's x or a touch on the window's left or right half. A line off the trace ends the run; the score is the lines drawn, and
the best while the window is open (nothing saved, unless Q10). It starts paused, moves only once started, and runs at 30 lines a second at most. Real time and constant motion: the least accessible
of the three, and not playable without sight.

The recommendation is A: no timing, so a keyboard, a screen reader, a slow pointer and a finger play it alike; nothing to save; the VM
runs only when a key comes (no frame loop); and it belongs to the OS it runs in (Jelly HD's own disk). B is the second choice.

### What it runs on

Gero on gero.wasm (recommended, Q7): the game is a Gero program, `app/game/sectors.gr`, compiled in the browser when the window opens
(as the Lab compiles), run by the module the Lab already ships (1,054,038 bytes, 269,384 gzipped, cached a year), on a small device
Jelly-OS defines. The device is ours, not gtx-16's:

| Address | What |
| --- | --- |
| `$8000` | the screen: 40 by 14 characters, a byte each (ASCII 32 to 126) |
| `$8230` | an attribute for each character: bit 0 inverse, bit 1 dim |
| `$FE00` | the keys held: up, down, left, right, action (Space, Enter), back (Backspace), pointer |
| `$FE01` | the keys pressed since the last step |
| `$FE02`, `$FE03` | the column and row the pointer pressed |
| `$FE04`, `$FE05` | the host's step counter; the program's "screen ready" |
| `$FE06` | a sound the program asks for; the host plays it and clears it |
| `$FE08` | a seed the host writes at start |
| `$FE10` on | the game's state, which the window words: disk, written, total, done; the head's row, column and free neighbours |

As landed, the map is `app/game/device.ts`'s (G1, `504cb58`): no seed; `$FE07` is the window's command, load disk n (written n + 1),
which the picker and Start over send; the state also holds the disks' count and the disk's size and place on the screen. Build on
that file, not this table.

The screen holds no words: the info line, the buttons and the status are the window's, from its `text.ts`, in the page's language.
The host pokes the keys, steps the VM until the program sets "screen ready" (a cap of steps, as the Lab's), peeks the screen and its
attributes, and redraws the rows that changed as DOM text (the screen `aria-hidden`, the status a polite `status`). It binds the
three exports the Lab doesn't (`peek`, `poke`, and `raise_irq` if G1 needs it) in `app/lab/module.ts`; the Lab itself doesn't change.

TypeScript instead: no device and no VM, simpler, and it could run on the phone; it loses what the Gero version shows: a game written
in the studio's own language, on its own VM, in a browser.

### The window, the icon, the phone

- **Desktop:** a `Sectors` window (`Secteurs`), about 520x500: the info line, the screen (the tube's black in the paper frame, as the
  Terminal's body), then the picker, Undo and Start over (the default button). The focus goes to the screen when it opens, so the
  arrows play at once; Tab leaves it; Esc closes. A desktop icon (Q9: the eighth, in the second column) and Jelly HD's item, an
  Application, with a new 1-bit icon drawn for it (a disk's surface as a grid of sectors, a written path through it; the mockup's
  icon sheet). `sectors` in the shell opens it, unlisted (see Hidden things). Its code is a chunk of the desktop's loaded when the
  window opens; gero.wasm loads then too, as the Lab's first Run loads it.
- **Phone:** no game (recommended, Q8), as the Lab: phones never load the desktop's code nor gero.wasm. The alternative is a `/play`
  page with touch controls: a route, a page in `pages.ts`, its preview image, gero.wasm on phones (269 KB gzipped).
- **Sound:** three cues in `app/os/sound/cues.ts`, our own, generated as the others: a short tick for a move, a low blip for a refused
  one, two rising notes when a disk is written. Each doubles something on screen; none plays with sound off or before a key or a
  click (the window opens on one).
- **Scores and storage:** nothing saved (recommended, Q10): every disk is open, the window remembers its disk while it is open, and
  a page load starts at disk 1. If the user wants the solved disks remembered: a `game` field in `jelly-os:settings`. The CNIL check,
  as I read it: article 82 of the Loi Informatique et Libertés exempts storage strictly necessary to a service the visitor asked for,
  and the CNIL's 2020 guidelines name interface personalisation among the exempt uses, which covers this; not checked with a lawyer.
  The legal notice's storage line would then name it, its words approved by the user as the icons' were on 1 Dec 2026.

### Budgets and tests

Budgets: nothing at load (a chunk and gero.wasm on open); CSP unchanged (`'wasm-unsafe-eval'` and same-origin fetches already
allow it). Tests: unit with the real module, headless, as the Lab's (`app/lab/expected.json`'s way): the program compiles; each disk's
stored solution writes it; a move into a bad or written sector is refused; undo; the state registers; the cue register; the screen
read back as text. Stories of the window's states under each phosphor and in French, with axe. e2e: open from the icon, Jelly HD and
`sectors`; play disk 1 to the end with the keyboard and again with clicks; the tablet size (a touch desktop) with taps; Esc and the
focus's return; the status's words; no `AudioContext` without a gesture. Lighthouse as before.

## 4. Hidden things

What makes one: found by curiosity, never in the way, never tricking (no fake error, no scare, nothing that plays or moves by itself,
nothing a visitor needs). Its words are real facts. It works with the keyboard and a screen reader, in both languages, and stores
nothing. The shell's are left out of `help`, as `more` and `exit` are today, and Tab completes them, so a curious `d` and Tab finds
`dmesg`.

| | What | Found by | Its words, from | Size | Recommended |
| --- | --- | --- | --- | --- | --- |
| H-a | `dmesg`: the boot's log, readable (the boot itself is `aria-hidden`) | typing it, Tab | the boot's own lines and labels (`app/os/boot/`): the visitor's machine read when typed, the OS's counts | S | yes |
| H-b | `uname -v`: the build | typing it | the commit the site was built from (`VERCEL_GIT_COMMIT_SHA`, else git) and the build's time, in `date`'s format | S | yes |
| H-c | `uptime`: since this tab's boot | typing it | the boot's time, kept in memory: `19:41:07 up 4 min, 1 user` | S | yes |
| H-d | About's credits | a click or Enter on the cat in About, a button named `Credits` | what the visitor's browser runs, read from `node_modules` at build: React (`react` and `react-dom`, one version), React Router, Base UI and zustand with their versions and licences, VT323 and its licence, gero and its; not `isbot` nor `@react-router/node`, which run only at build | S | yes |
| H-e | the phone's About | a tap on the footer's `Jelly-OS 1.0`, a button | About's lines, `uname -v`'s, the credits | S | yes |
| H-f | type-to-select | typing a name's first letters on the desktop or in a folder selects that icon | the icons' own names | S | yes |
| H-g | Shift held through the boot adds the build's lines to the log | holding Shift (a lone Shift doesn't skip the boot) | the build's facts | S | no: H-a and H-b say the same, it lengthens a boot, and a touch screen has no Shift |
| H-h | `cal`: the month, the days with log lines in inverse video | typing it | the log's days | M | later |
| H-i | `sectors` opens the game | typing it, Tab | - | XS | with the game |
| H-j | `bitmap` opens Bitmap | typing it, Tab | - | XS | with Bitmap (Q19: no desktop icon) |

`#d-dmesg` draws H-a to H-c, `#d-about` H-d and `#p-about` H-e. Their French, for H1 to confirm: `dmesg`'s labels are the boot's
(already French); `uptime` as `19:41:07 en marche depuis 4 min, 1 utilisateur`; the credits' `Built with` as `Construit avec`, the
button `Credits` as `Crédits`; the phone sheet's `Commit` and `Date` the same in both. Not proposed, and why: a joke command (`sudo`'s scolding, `fortune`,
a talking cow), which invents words; another game's cheat code, which is someone else's game; a file pretending to be secret, which
tricks; anything that beeps or moves on its own.

Tests: unit for each command's lines in both languages (a fake clock and a fake machine), completion; e2e for the commands, About's
credits by keyboard and screen reader name, the phone's sheet (tap, Esc, back), type-to-select on the desktop and in a folder.

## 5. A paint app

Added after the answers, at the user's word on 1 Dec 2026: "We should add Paint too". Its questions are 14 to 19, answered the same
day, each as recommended ([the answers](#the-users-answers)).

### The surface, and the rule on canvases

The project's rule is that nothing on screen is drawn into a canvas (CLAUDE.md). A drawing is the visitor's own pixels, not text, but
the rule doesn't say text only. So the surface was measured first. Four ways to show a 1-bit bitmap at a whole scale, in the real
Chrome (headless) at full speed and with its CPU slowed 4x: a pencil stroke of 3 pixels a frame for 120 frames, then a fill turning
half the bitmap to ink at once. The time is the main thread's per frame (Chrome's `TaskDuration`):

| The surface as | 128x96 at 4x | 128x96 at 4x, CPU x4 | 192x144 at 3x, CPU x4 | Elements |
| --- | --- | --- | --- | --- |
| a cell per pixel, in the DOM | 3.7 ms | 8.6 ms | 19.1 ms, 17 frames of 120 late | 12,288 to 27,648 |
| one SVG path per row | 0.5 ms | 0.2 ms | 0.3 ms | 96 to 144 |
| an image rebuilt each frame (a 1-bit BMP as `data:`) | 0.7 ms | 0.5 ms | 0.6 ms | 1 |
| a `<canvas>` | 0.3 ms | 0.3 ms | 0.1 ms | 1 |

Every way but the DOM grid at 192x144 kept every frame at 16.7 ms, the fill's included, so at 128x96 all four keep up. The times
under a millisecond are within the measure's noise (they even drop when the CPU is slowed: Chrome's `TaskDuration` leaves out the
raster), so they say "cheap", not which is cheapest. What separates them is the DOM grid: ten times the others' work at 128x96 and
growing with the bitmap, 12,288 elements. The options (Q14):

- **One SVG path per row** (recommended). As cheap as a canvas, as far as the bench can tell, and in the DOM as the icons are (one square path per
  pixel, `docs/design.md` Icons), so the rule holds as written. The renderer redraws only the rows a tool touched, each row's ink as
  runs (`M x y h n v1 h -n z`).
- **A `<canvas>` for the surface only**, as an exception written into CLAUDE.md with the user's go. No faster where it matters, and
  the rule gets its first exception.
- **A cell per pixel**: it keeps up at 128x96, at half a frame's budget on a slow CPU, and falls behind at 192x144. An image
  rebuilt each frame also works, but shows each stroke a decode later and
  is no simpler.

The bitmap is 128 by 96, 1-bit (ink and paper), shown at 4x (512x384) where the desktop has the room and at 3x (384x288) where it
doesn't (768x520): a whole scale always, as the icons are. Saving it as a PNG needs no canvas either: a 1-bit PNG with a two-colour
palette is a few chunks around zlib'd rows, which `CompressionStream("deflate")` gives. Probed: 128x96 at 4x encoded in 11 ms to 505
bytes and read back by Chrome as 512x384 (`mockups/phase-3-bench/png.mjs`).

### Its name

"Paint" is the name of Microsoft's app in Windows, and MacPaint was Apple's; the OS takes neither's names. Recommended (Q15):
**Bitmap**, `Bitmap` in French too, as French developers say it: what it makes, a plain noun like the OS's other apps (Lab,
Terminal), short on an icon's label, and no other system's paint app. Its window is `Bitmap`, its file `bitmap.png`. The others:
Paint, the user's word; Draw (`Dessin`).

### Its tools

Ours: the tools are words, not pictures, and share one column with the patterns, beside the drawing; six patterns defined here,
each laid down anchored to the bitmap (a stroke in Checks lines up with a fill in Checks); no icon, pattern or palette from MacPaint
or Microsoft Paint. `#d-bitmap` draws it.

- **Tools** (Q16): Pencil (the pattern under the pointer, a pixel at a time), Eraser (paper, 4 by 4 pixels), Line, Box (an outline),
  Fill (the paper around the point, filled with the pattern). `Crayon`, `Gomme`, `Ligne`, `Cadre`, `Remplir`.
- **Patterns**: Ink, Paper, Checks, Dots, Diagonal, Stripes (`Encre`, `Papier`, `Damier`, `Points`, `Diagonales`, `Rayures`), as
  swatches in two columns under the tools, the current one in a second frame.
- **Undo**, 20 steps back, and **New**, which clears the drawing (Undo brings it back, so New asks nothing).
- **The info line**: the tool and the pattern (`Fill, Diagonal`, `Remplir, Diagonales`) and the pointer's or the cursor's place
  (`x 90, y 30`).
- **The menu bar** follows the front window: File: New, Save as PNG..., Close Window (`Nouveau`, `Enregistrer en PNG...`); Edit:
  Undo, Copy (the picture, as a PNG, on the clipboard; `Annuler`, `Copier`); Special and Window as everywhere. Undo comes back to Edit
  here, where it can act, as design.md's menu rule wants. Copy means the picture here, never dim, where design.md's Copy is the
  text selected in the window: P1 writes that into design.md's paragraph on Copy.
- **Keys**: the tools and the patterns are two radio groups, reached by Tab and moved through with the arrows, in either language
  (no letter keys: the tools' initials differ between English and French, and Crayon and Cadre share theirs). On the surface the arrows
  move the cursor a pixel (with Shift, 8); Space or Enter lays a pixel (Pencil, Eraser), sets one corner then the other (Line, Box; Esc
  drops the first) or fills (Fill); Ctrl+Z (⌘Z) undoes. Tab leaves the surface; Esc closes the window when no corner is waiting.
- **Pointer**: mouse, pen and touch alike (pointer events, `touch-action: none` on the surface); a desktop on a tablet draws with a
  finger.

### Keeping a drawing

Nothing is kept between visits (recommended, Q17). The drawing lasts until the page reloads, in memory: a window closed and opened
again shows it. Save as PNG... downloads `bitmap.png`, 512x384, in the phosphor's two colours as they are on screen: a file the
visitor keeps, nothing stored by the site or in the browser. Copy puts the same picture on the clipboard. The legal notice doesn't
change.

To keep the drawing between visits instead: about 1.5 KB in `localStorage`, and a new clause in the legal notice's storage line for
the user to approve, as the icons' was. As I read article 82 and the CNIL's 2020 guidelines, storage strictly necessary to a service
the visitor asked for needs no consent; not checked with a lawyer.

### The phone

No Bitmap on the phone (recommended, Q18), as the Lab and Sectors: phones never load the desktop's code. Nothing takes its place:
the Lab's card sends phones to gero-lab, but no site of ours paints. The alternative: a `/draw` page with touch.

### Accessibility, honestly

- The tools and the patterns are labelled radio groups; New, Save as PNG, Copy and Undo are menu items and keys; everything opens,
  works and closes with no mouse.
- Drawing by keyboard works, a pixel, a line or a box at a time. A polite status says where the cursor is and what is under it as
  it moves (`x 90, y 30, ink`; `encre`, and `paper`, `papier`), throttled, and says the tool and the pattern when they change.
- The surface is an `application` named `Drawing, 128 by 96` (`Dessin, 128 sur 96`), not an image: a screen reader in browse mode
  keeps the arrows, Space and Enter for itself on an image, and would never hand them to the drawing. So a screen reader user can
  draw, and hears where the cursor is and what is under it.
- What a screen reader can't do is see the picture: the status says one pixel at a time, and nothing describes the whole. No
  description pretends otherwise.
- Nothing moves on its own; nothing plays but the windows' own clicks.

### Its icon, and where it opens

The game has the desktop's spare icon (Q9). A ninth icon would put the smallest desktop's icons in three columns, 384px of its 768,
and leave the Readme the desktop opens with too little room. Recommended (Q19): no desktop icon. Bitmap opens from Jelly HD, an
Application with an icon of its own (a framed picture: `#bitmap-icons`), and from the Terminal (`bitmap`, unlisted, as `sectors`:
H-j). The
others: a desktop icon, the smallest desktops taking a third column; a desktop folder holding Sectors and Bitmap.

### Budgets, tests, size

Nothing at load (its window is a chunk); the CSP doesn't change (`CompressionStream`, `Blob` and the clipboard need nothing new, and
a download is a link); nothing stored. Tests: unit for each tool on the model (a line's ends and steps, a box, a fill bounded by ink
and by the edges, the patterns' anchoring, the eraser), Undo's depth and New, the renderer's runs, the PNG (decoded pixel for pixel by
`sharp`, already a dev dependency); stories of the window under each phosphor and in French, with axe; e2e: drawing with the mouse and
with keys, Undo, New, Save as PNG (a download, a valid 512x384 PNG), Copy (with the clipboard permission), taps at a tablet's size, Esc,
the focus. Size L: one child, P1, Opus at high effort (its look and its accessibility are judgment), after G2 and K2, before H1.

## Across all of it

- **Our own OS.** The game's icon and its device, and Bitmap's name, icon, tools and patterns, are drawn and defined for this plan;
  nothing from Apple, Microsoft or Fallout. The credits name libraries, not systems.
- **Text in the DOM.** The log, the game's screen (characters with inverse and dim), the credits: all text. Bitmap's surface is
  SVG, a path per row (Q14). No canvas anywhere, which is also why gtx-16 waits.
- **Both languages.** Every word of ours in a `text.ts` beside its code, French required, in the glossary's style (`vous`, a
  no-break space before `:`, straight apostrophes). The repositories' subjects stay English with `lang="en"` (Q2).
- **Storage.** Nothing new (Q10's and Q17's answers); the legal notice's storage line doesn't change.
- **CSP.** Unchanged: the log is read at build (`connect-src 'self'` holds), the game runs the module the policy already allows.
- **Lighthouse and e2e.** The tested pages (`/`, `/projects/hundo`, `/contact`) keep 100 in accessibility, best practices and SEO, 0.9
  in performance and CLS 0 on both presets, and the desktop's estimated LCP 1000 ms; the first load's observed LCP stays under
  `e2e/boot.spec.ts`'s 4.5 s. The only change at load is the phone's home: the Log section, prerendered, below the fold.
- **Desktop and phone.** The Log: a window and `git log` on the desktop, a section on the phone. The game and Bitmap: the desktop
  only (Q8, Q18). The hidden things: the shell and the desktop, and the phone's About.

## The tasks

A release branch, `phase-3`, as Phase 2 and i18n had (Q11): each task lands there on the user's go, and `main` gets all of it in one
fast-forward after F1. Phase 2's [release branch](phase-2.md#the-release-branch) section holds for it, `phase-3` for `phase-2`,
less what was the contact form's (C1's early preview, the Resend key). Every task: its child cut from `origin/phase-3`, the check through q, `pnpm e2e` through q when a page or window
changes, a visual task compared at 1:1 with `mockups/phase-3.html` (`node scripts/look.mjs --mockup phase-3.html --selector
"#d-log"`), a difference from `docs/design.md` changing it in the same commit, the packet and the reviewer before the commit.

| ID | Task | Kind | Model | Effort | Size | After |
| --- | --- | --- | --- | --- | --- | --- |
| B0 | `phase-3` (the PR after a push) | ops | opener | - | - | this plan on `main` |
| U1 | A token and a deploy hook | ops | user | - | - | - |
| K1 | The log's data: fetch, shape, build, refresh | code | Sonnet | high | M | B0 |
| G1 | The game's device and program | code | Opus | high | L | B0 |
| K2 | The Log window, `git log`, the phone's section | code | Sonnet | high | M | K1 |
| G2 | The game's window and icon | code | Sonnet | high | M | G1 |
| P1 | Bitmap, the paint app | code | Opus | high | L | G2, K2 |
| H1 | Hidden things | code, words | Opus | high | M | K2, G2, P1 |
| F1 | The sweep, the release review | code | Opus | high | M | all above, U1 |
| M | `phase-3` into `main` | ops | opener | - | - | F1, the user's go |

S is a few files, M a module with its window or page and their tests, L a new subsystem.

**What runs at the same time.**

0. B0 (the opener); the user does U1 whenever they like, before K1's push.
1. K1 and G1.
2. K2 and G2.
3. P1.
4. H1.
5. F1, then M.

The opener runs them one at a time, in this order: G1, K1 (its push after U1), G2, K2, P1, H1, F1; the waves above say which
could run together. The critical path is B0 → G1 → G2 → P1 →
H1 → F1 → M; the log's is U1 and K1 → K2.

**Who owns what.** Wave 1 shares no file: K1 owns `scripts/github-log.mjs`, `app/core/log.ts` and its fixture, `package.json`'s
scripts, `ci.yml`, `refresh.yml`, `.gitignore` and README Build and Hosting; G1 owns `app/game/`, `app/lab/module.ts` (new bindings
only), `app/os/sound/cues.ts` and design.md's Sound section (the three cues). In wave 2, K2 and G2 each add a line to `app/os/desktop/registry.ts`,
`app/os/desktop/apps/launch.ts`, `app/os/desktop/apps/folder-model.ts` (Jelly HD), `app/os/desktop/apps/titles.ts`,
`e2e/axe.spec.ts`, `e2e/aria.spec.ts`, `e2e/keyboard.spec.ts`, `e2e/i18n-words.ts` and a section each in `docs/design.md`, where a
rebase conflict goes to the later task; K2 alone touches `app/core/shell.ts`, `app/core/shell-text.ts`, `app/core/complete.ts` and
`app/os/phone/home-sections.ts`; G2 alone `app/os/desktop/surface/desktop-icons.ts`, `app/os/desktop/surface/icon-grid.ts`,
`app/os/icons/grids.ts` and `app/os/icons/names.ts`. Those shared lines are additions to registries, as Phase 2's L2 and C2 made in
one wave. P1 comes after both, as it
adds to the same registries, to `use-menus.ts` (Bitmap's File and Edit) and to Jelly HD; it owns `app/os/bitmap/`. H1 comes last
because it adds to the shell again (`sectors`, `bitmap`) and to the boot, About and the phone's footer.

### B0 `phase-3` (the opener)

On the user's go, once this plan's commit is on `main`: `git fetch origin`, `git push origin origin/main:refs/heads/phase-3`; after the
first task's push, the draft pull request into `main`.

### U1 A token and a deploy hook (the user's)

- A fine-grained personal access token on GitHub: public repositories, read-only, no permission, an expiry the user picks; in the
  Vercel project as `GITHUB_TOKEN`, for Production and for Preview on every branch (a preview without it fails its build). When it
  expires the daily build fails and production keeps the last log, so the expiry is a date to renew it by.
- A Vercel deploy hook for `main` (the project's Git settings), its URL saved as the repository secret `VERCEL_DEPLOY_HOOK` on
  salty-max/jellycat. Whoever holds it can start a build, so it lives nowhere else.

A child creates neither. Without them K1 still lands: CI reads with its own token, and the refresh skips.

### K1 The log's data (code)

**Delivers** what [at build or in the browser](#at-build-or-in-the-browser) recommends: the script and `pnpm log` (run by `dev`,
`build`, `check` and Vitest's `globalSetup`), `app/core/log.ts` (the types and the shaping rule), the fixture, `.cache/log/` and the
imported file gitignored, `ci.yml`'s token, `refresh.yml`, README Build (the log, the token, the fixture, the failure) and Hosting
(the variable, the hook), plan.md's line.

**Checks:** the unit tests listed under the log; `pnpm check` from a clean clone with and without a token; one real build's JSON read
against GitHub by hand.

### G1 The game's device and program (code, Opus)

**Delivers** the concept the user picks (Q6) on the engine they pick (Q7). For Sectors on Gero: `app/game/device.ts` (the map above,
the host's step, peek, poke, the cue), the bindings in `app/lab/module.ts`, `app/game/sectors.gr` and its 12 disks with their
solutions, `app/game/run.ts` (the slice and cap, as the Lab's), the three cues, and a headless player for the tests. Checks the
working title against known games' titles. No window.

**Checks:** the unit tests listed under the game, all against the real module.

### K2 The Log window, `git log`, the phone's section (code)

**Delivers** [where it lives](#where-it-lives), matched to `#d-log`, `#d-gitlog` and `#p-log`: `app/os/log/` (the window, its
`text.ts`, its CSS), the registry and Jelly HD lines, `git log` in the shell with completion and `help`'s line, the phone's section,
`docs/design.md`'s Log section and Shell and Phone lines, the e2e listed under the log.

### G2 The game's window and icon (code)

**Delivers** [the window](#the-window-the-icon-the-phone), matched to `#g-sectors` and the icon sheet: `app/os/game/` (the window,
input from keys, pointer and touch, the status, its `text.ts`), the icon's two grids and its name, the desktop icon and Jelly HD's
item, `docs/design.md`'s section, the e2e listed under the game. Two things the new icon changes:
- A saved layout: `layoutFor` (`icon-grid.ts`) draws the default layout when the save lacks an icon, so every visitor who moved
  their icons would see them jump back the day the game ships, and their next drag would overwrite the save. G2 keeps the saved
  cells and puts only the new icon on its default cell, or the free cell nearest it, with a unit test.
- The default layout's columns: at the heights whose rows hold seven, the eighth icon makes a second column. G2 rechecks the
  Readme's opening (`geometry.ts`, `opening`) at 1280x828 and 1280x900, shoots both, and updates design.md's Desktop lines on the
  columns.

### P1 Bitmap, the paint app (code, Opus)

**Delivers** [§5](#5-a-paint-app) as the user answered Q14 to Q19 (each as recommended), matched to `#d-bitmap` and `#bitmap-icons`: `app/os/bitmap/` (the
model and its tools, the row renderer, the PNG encoder, the window with its tools, patterns, info line, status and keyboard cursor, its
`text.ts`), the icon's grids and name, Jelly HD's item and `openBitmap`, Bitmap's File and Edit in `use-menus.ts`, `docs/design.md`'s
Bitmap section and its menu map's row, the tests listed there. No shell command (H1's `bitmap`).

### H1 Hidden things (code and words, Opus)

**Delivers** the ones the user picks (Q12) from [the table](#4-hidden-things), matched to `#d-dmesg`, `#d-about` and `#p-about`: the
commands in `app/core/shell.ts` and their words in `shell-text.ts`, the boot's facts shared with `dmesg`, the build's facts written at
build (a module the build fills, read by `uname -v` and both Abouts), About's credits, the phone's About sheet, type-to-select,
`sectors` and, with Q19's answer, `bitmap` (H-i and H-j, unlisted, opening the game and Bitmap), `docs/design.md`'s
lines, the tests listed there.

### F1 The sweep, the release review (code, Opus)

As Phase 2's F1: the focus walk and a reduced-motion run over everything Phase 3 added; `pnpm check`, `pnpm e2e` and both
Lighthouse configs in each language on the tip; the walk on `phase-3`'s preview (the Log with real data, the game, the hidden
things); plan.md's decisions and Phase 3 marked done; README; the release packet over
`origin/main..HEAD`, read by the reviewer, recorded with `--again`; the report with the tip's sha.

### M `phase-3` into `main` (the opener)

On the user's one go: `git fetch origin`, `git push origin <the sha F1 reported>:refs/heads/main`; CI on `main`, Vercel's deploy, F1's
probe. Then the refresh, which can only be tried once `refresh.yml` is on `main` (GitHub runs a scheduled or hand-started workflow
from the default branch): F1 starts it by hand once and reads the new production log, and the next morning's scheduled run is
checked. Then, on another go, `phase-3` deleted on origin.

## Questions for the user

Asked through the opener, the recommended option first.

1. **What does the log show?** (a) A line per repository per day with a `feat` or `fix` commit (the day's count and its newest
   `feat` or `fix` subject), plus releases with a version tag: 115 lines in November (recommended). (b) Releases only: 29 lines, and
   the web apps, the tools and primer never appear. (c) Every commit: 891 lines in November, 370 of them hundo's.
2. **The commit subjects on a French page?** (a) As written, in English, marked `lang="en"`, as gero's output in the Lab
   (recommended). (b) Left out: names, counts, tags and dates only, all in the page's language.
3. **How is the log fetched and kept fresh?** (a) At build, rebuilt daily by a scheduled workflow and a Vercel deploy hook; a
   read-only token in Vercel and the hook in GitHub's secrets, both yours to create (recommended). (b) At build, as fresh as the
   last push: the token only. (c) A daily workflow commits the data to the repository, no token in Vercel, a commit a day on `main`.
   (d) In the browser: visitors' addresses go to GitHub, the CSP and the privacy notice change, 60 requests an hour per visitor.
4. **Where does the log live?** (a) A Log window from Jelly HD, `git log` in the Terminal, and a section on the phone's home with the
   latest 6 lines (recommended). (b) The same plus a `/log` page with its own address, opening the window on the desktop as `/contact`
   does. (c) The desktop and the Terminal only.
5. **gtx-16?** (a) Drop it from Phase 3; plan.md says it comes back once gtx-16 is public, with a web export and a cart beyond its
   example (recommended). (b) First a task in gtx-16's own repository for its web host, then carts in a later phase. (c) Drop it for
   good.
6. **Which game?** (a) Sectors: write every free sector of a disk in one stroke; turn-based, 12 disks (recommended). (b) Afterglow:
   remember a pattern as it fades; levels. (c) Raster: keep the beam's dot on the trace; real time.
7. **What does it run on?** (a) Gero, on gero.wasm and a small device of our own (recommended). (b) TypeScript.
8. **Does the phone get the game?** (a) No, as the Lab (recommended). (b) A `/play` page with touch controls.
9. **Which gets the desktop's one spare icon?** (a) The game (recommended). (b) The Log. (c) Neither: both from Jelly HD.
10. **Does the game remember anything?** (a) Nothing between visits: every disk is open, and Afterglow's or Raster's best lasts while
    the window is open (recommended). (b) The solved disks (or the best score), in the settings, with a new line in the legal notice
    for you to approve.
11. **Does Phase 3 ship at once?** (a) From a `phase-3` release branch, one merge at the end, as Phase 2 and i18n (recommended).
    (b) Each task to `main` as it is done.
12. **Which hidden things?** (a) H-a to H-f: `dmesg`, `uname -v`, `uptime`, About's credits, the phone's About, type-to-select
    (recommended). (b) Those and H-g (Shift through the boot) and H-h (`cal`). (c) The shell's three only (H-a to H-c).
13. **Other games' names in the log?** Hundo's subjects name the games its guides cover. (a) Shown as written, except the names the
    project bans (Fallout, Vault-Tec, RobCo, Pip-Boy), whose subject is left out and its count kept (recommended). (b) Hundo's subjects
    always left out: its lines show the count only. (c) As written, with no list.

14. **Bitmap's surface, and the rule on canvases?** (a) SVG, one path per row of a 128x96 1-bit bitmap, at 4x (3x on the smallest
    desktop): measured as cheap as a canvas, and the rule holds (recommended). (b) A `<canvas>` for the surface only, an exception
    written into CLAUDE.md. (c) A cell per pixel in the DOM: it keeps up at 128x96, with ten times the work, and falls behind at
    192x144.
15. **Its name?** (a) Bitmap, in both languages (recommended). (b) Paint, which is also Microsoft's app's name. (c) Draw (`Dessin`).
16. **Its tools?** (a) Pencil, Eraser, Line, Box, Fill, six patterns, Undo and New (recommended). (b) Those and an oval and a text
    tool. (c) Pencil, Eraser and Undo only.
17. **Keeping a drawing?** (a) Nothing between visits: the drawing lasts until the page reloads; Save as PNG downloads a file, Copy
    puts it on the clipboard (recommended). (b) The drawing kept in the browser between visits, with a new clause in the legal
    notice for you to approve. (c) Nothing at all: no download, no copy.
18. **Bitmap on the phone?** (a) No, and nothing in its place (recommended). (b) A `/draw` page with touch.
19. **Where does Bitmap open?** (a) From Jelly HD and the Terminal, with no desktop icon (recommended). (b) A desktop icon, the
    smallest desktops taking a third column. (c) A desktop folder holding Sectors and Bitmap.

## The user's answers

Given on 1 Dec 2026, through the opener, in three answers; the user's words as they picked them.

- **The game** (Q6): "Sectors (Recommended)".
- **The log** (Q1, Q3): "As recommended". A line per repository per day with a `feat` or `fix` commit (the day's count and its newest
  `feat` or `fix` subject), plus releases with a version tag; read at build, rebuilt daily by a scheduled workflow calling a Vercel
  deploy hook. U1, the read-only token as Vercel's `GITHUB_TOKEN` and the hook as the secret `VERCEL_DEPLOY_HOOK`, is the user's.
- **Everything else** (Q2, Q4, Q5, Q7 to Q13): "Yes, as recommended (Recommended)". So:
  - Q2: the subjects as written, in English, marked `lang="en"` on a French page;
  - Q4: a Log window from Jelly HD, `git log` in the Terminal, and the latest 6 lines on the phone's home; no `/log` page;
  - Q5: gtx-16 stays out of Phase 3, and plan.md says it comes back once gtx-16 is public, with a web export and a cart beyond its
    example;
  - Q7: Gero, on gero.wasm and a small device of our own;
  - Q8: no game on the phone;
  - Q9: the desktop's spare icon is the game's;
  - Q10: nothing remembered between visits;
  - Q11: a `phase-3` release branch, one merge into `main` at the end;
  - Q12: `dmesg`, `uname -v`, `uptime`, About's credits, the phone's About and type-to-select (H-a to H-f);
  - Q13: other games' names shown as the repositories write them, except the names the project bans, whose subject is left out and
    its count kept.

Questions 14 to 19, on Bitmap, came after these, at the user's word "We should add Paint too", and were answered the same day,
1 Dec 2026, through the opener, in two answers; the user's words as they picked them.

- **The name** (Q15): "Bitmap (Recommended)".
- **Everything else** (Q14, Q16 to Q19): "Yes, as recommended (Recommended)". So:
  - Q14: the surface is SVG, one path per row of a 128x96 1-bit bitmap, at 4x (3x on the smallest desktop); no canvas, and the rule
    stays as written;
  - Q16: Pencil, Eraser, Line, Box and Fill, the six patterns, Undo and New, with the menus and keys of [its tools](#its-tools);
  - Q17: nothing kept between visits; the drawing lasts until the page reloads; Save as PNG and Copy;
  - Q18: no Bitmap on the phone, and nothing in its place;
  - Q19: Bitmap opens from Jelly HD and from the Terminal's unlisted `bitmap` (H-j), with no desktop icon.

Not taken, for questions 1 to 13: releases alone or every commit; the subjects left out; the log in the browser, by pushes only, or committed daily; a
`/log` page, or the desktop and the Terminal only (no section on the phone); a task for gtx-16's web host, or dropping it for good; Afterglow and Raster; TypeScript; a `/play` page; the icon for
the Log, or none; the solved disks saved; each task to `main`; Shift through the boot and `cal`, or the shell's three only; hundo's subjects always left out, or
no list. For questions 14 to 19: a canvas, or a cell per pixel; the names Paint and Draw; an oval and a text tool, or Pencil,
Eraser and Undo only; the drawing kept in the browser, or no download and no copy; a `/draw` page; a desktop icon with a third
column, or a folder holding Sectors and Bitmap.

## Findings

- **gtx-16's README is stale.** Its Status says "The spec is settled in shape and unimplemented ... Nothing in this repo runs yet."
  `main` has the cart codec, the compiler, the machine, the audio engine and an SDL3 window host. Updating it is gtx-16's own task,
  if the user wants it.
- **The Lab's binding leaves three exports unbound** (`gero_vm_peek`, `gero_vm_poke`, `gero_vm_raise_irq`): not a bug, the Lab has no
  use for them; G1 adds the first two.
