# Boot

> Written in stages: the sections below keep the plan as it was when each decision was taken. Where one still says "the still boot
> screen" or the cat, the user's later answers ("After the user's first look", and "(a) Dark tube, full power-on") and design.md's Boot
> section are what holds.

The desktop's boot was a still screen: the cat at 4x, `Jelly-OS 1.0` as the page's `h1`, `Starting up` in the dim tone, held at least
1.3 s from the first paint while the desktop's chunk loads (`app/os/layout.tsx`, `BOOT_MS`, now gone). Before Phase 3 the user wanted a real
old-school boot animation. This is the plan, the user's answers, and what was built from them; the rules it left are in
[design.md](design.md#boot).

The mockup is [`mockups/boot.html`](../mockups/boot.html): one file that plays at real speed, with Replay, Pause, a frame back or
forward (16.7 ms), a phase back or forward and a scrubber, three sequences (A, B, C), each from a page load or from Special >
Restart, three lengths, the three phosphors, reduced motion and sound. A click or a key in the tube skips, as the real one does. Every
frame is a pure function of the time, as the built one is (`app/os/boot/frame.ts`). The key frames of each run, shot at 1:1 in the
real Chrome, were in `.cache/boot/shots/` (a PNG per frame, and a strip per run at half size).

## The user's answers (27 Nov 2026)

- **Sequence**: first "do a start up sequence"; asked to confirm, "Full power-on (A)". So A, Cold start, plays on page loads too:
  dark, a dot, a line, the raster, the boot log, then the desktop, accepting the cut to dark at hydration. Restart does the same.
- **Length**: "Standard (Recommended)": A's standard timings.
- **When**: "First load per tab + Restart (Recommended)". Moving between pages doesn't replay it. Any key or click skips.
- **Phones**: "Nothing (Recommended)".
- **Sound**: "A beep after the log (Recommended)": with sound on, one short beep when the log ends; Restart keeps its rising tone; a page
  load stays silent.

## The sequence (A, Cold start)

From a **page load** the prerendered boot screen is the first paint, as it is today, and nothing changes until the page has hydrated
and the boot's code is there. Then:

| Phase | What the tube shows | Length |
| --- | --- | --- |
| Before hydration | The prerendered boot screen, unchanged | the page's own time |
| Dark | The picture cuts to black (an opaque cover over the boot screen, which stays mounted under it) | 260 ms |
| On | A dot, the dot stretching into a line, the raster opening from the line, its brightness and the glow settling | 700 ms |
| Log | The log types out (below), then holds on screen until the desktop is there | 2164 ms |
| Desktop | As today, once its chunk is there | |

**3124 ms from the hydrated page** (see the user's note below: the mockup's boot screen after the log, 700 ms, is gone). On the desktop
preset (a fast line) that is about 3.4 s from the first paint, where the still screen showed the desktop at 1.3 s.

From **Special > Restart** (and the shut-down screen's click, which restarts) the picture closes first: Restart closes every window as
today (`closeAllWindows()`, before `onRestart`), then the picture (the bare desktop, or the shut-down screen) closes to a bright line
and the line to a dot (520 ms), and the same phases follow, the layout swapping the desktop for the boot screen while the tube is
dark. **3644 ms from the pick.**

The cut to dark on a page load is the price of A that the plan warned about: on a slow line the visitor sees `Starting up` for a
second or two, then the screen goes off and comes back on. The user chose it knowing that.

The other two sequences stayed in the mockup as the record: B (the boot screen is the first frame and the log follows, 2.42 s) and C
(the lines check in under the boot screen, 1.68 s).

## After the user's first look (29 Nov 2026)

"I found out that the old loading screen is still present before and after the boot animation." The still boot screen showed in
these places (f42e502):

1. **Before**: the prerendered first paint, until the page hydrated and the boot's code arrived, then the cut to dark.
2. **After the log**: the `still` phase, 700 ms, on a load and on a Restart.
3. **After the log or a skip, while the desktop's code was still loading**: the cover went and the boot screen showed. Not in the first
   list; found while building the fix.
4. **Without an animation**: a later load in the tab, a window widened past the breakpoint and reduced motion hold it for `BOOT_MS`
   (1300 ms), and a Restart under reduced motion shows it until the desktop is ready.

**Built now: 2 and 3.** The still phase is gone, the log goes to the desktop (3124 ms, 3644 ms from Restart), and if the desktop's code
isn't there when the boot ends or is skipped, the log is held, complete, under its cover until it is: the dark tube, never the boot
screen. The first paint (1) and the no-animation cases (4) are the user's to decide: the options and their Lighthouse numbers are in
the section below.

## The first paint and the no-animation cases: options (29 Nov 2026, measured, not built)

The still boot screen is the page's first paint and the whole LCP today. Taking it away costs something, and each option below was
prototyped on top of 24700d4 and measured: Lighthouse's desktop preset (three runs each of `/`, `/projects/hundo`, `/contact`, with
this machine busy: load average 14 to 26, which moved single runs by up to 0.1) and, because Lighthouse's throttled estimate can hide
what a visitor sees, real Chrome unthrottled (FCP, every LCP entry, CLS). The prototypes are `.cache/boot/proto/proto-a.patch` and
`proto-c.patch`; the probe is `lcpprobe.mjs`.

| | Lighthouse desktop (median) | Real Chrome, first load | CI bounds (LCP at most 1000 ms, CLS 0) |
| --- | --- | --- | --- |
| **Today** (the still boot screen, then the cut to dark) | performance 1.00, FCP 0.25 to 0.3 s, LCP 0.25 to 0.3 s, SI 0.5 s, CLS 0 | LCP is the `h1` at 0.1 to 0.2 s | hold |
| **(a)** the dark tube is the first paint; the boot screen's name and line stay in the DOM, visually hidden | performance **0.96**, FCP 0.2 to 0.3 s, LCP 0.7 to 0.8 s, SI 1.9 s, CLS 0 | FCP **1.1 to 1.2 s** (the log's first character), LCP **3.3 s**: the desktop's `Jelly HD` label, the first large text to paint | hold, but only because Lighthouse's estimate (0.7 s) is far under what Chrome observed (3.3 s): an honest bound is ~4 s observed |
| **(b)** (a) plus the power-on in CSS on the prerendered page, before any script | the same as (a), by construction: no text or image paints sooner, only a dot, a line and a glow. Not built or measured separately | the same as (a): FCP and LCP follow text | the same as (a) |
| **(c)** the first paint is the log's own first line, `Jelly-OS 1.0 tty1`, the page's `h1`, at the log's corner of the dark tube; the log continues from it | performance **0.98** on `/`, 0.96 to 0.97 on the other two (one run 0.87 from a busy machine), FCP 0.28 to 0.32 s, LCP 0.28 s on `/`, **0.84 to 0.87 s** on `/contact` and `/projects/hundo` (1.06 s once), SI 1.5 to 1.6 s, CLS 0 | FCP and LCP **0.06 to 0.2 s**, one LCP entry, the `h1`; CLS 0 | hold on `/`; the other two come close to 1000 ms (see below) |

What I'd say about each:

- **(a)** is the cheapest and the least honest: a visitor on a normal line waits 1.1 s for the first character and 3.3 s for the
  desktop, and the CI number says 0.7 s. The score holds (0.96), but the LCP assertion would have to move to an observed bound.
- **(b)** hides the dead time before hydration (the dot and the line start at once), at the same cost as (a). It also puts the
  power-on in CSS, which the pure frame function and its tests don't cover, and it runs twice the effect code.
- **(c)** is the only one whose first paint is real, contentful text, and it makes the first paint part of the boot, not a screen the
  boot replaces: the machine is already printing its first line when the page arrives. The price: a page load has no power-on (dark,
  dot, line, raster: Restart keeps it, since a restart has a picture to close), and its log is 2158 ms from the first paint minus the
  banner, about 2.1 s from the hydrated page. It also costs Speed Index (0.5 to 1.5 s) and so about 0.02 of performance. The two
  non-home pages' LCP (0.85 s) is the log's block painted a hair larger than the `h1` (it carries the banner and the cursor): the
  build would paint the banner only in the `h1` and start the log's block under it, so its first paint is smaller, which the e2e
  LCP check and the 1000 ms bound would keep honest. I expect LCP back at 0.3 s; that is not measured.

A crawler and a visitor without script get the prerendered HTML in every option: the phone's page (the studio's text, the projects,
the README) is in it and shown when script is off, and the page's `h1` (`Jelly-OS 1.0`; `Jelly-OS 1.0 tty1` in (c)) is in the HTML. In
(a) and (b) the name and `Starting up` are visually hidden text. Nothing in any option paints text invisibly to move LCP.

**The no-animation cases** (a later load in the tab, a window widened past the breakpoint, reduced motion, a Restart under reduced
motion): they show the first paint's tube until the desktop's code is there, and the 1300 ms floor goes, since there is no boot
screen left to show for a while: the desktop shows as soon as it can (a frame or two on a window widened, about 0.3 s on a first
visit's line). In (c) that tube is the banner line and a cursor; in (a) and (b) it is dark.

**Recommendation: (c)**, with a Restart that keeps the full power-on and a page load whose "power-on" is the page arriving. If the
user wants the power-on on loads too, (b) is the way, and its price is the (a) row.

**The user's answer: "(a) Dark tube, full power-on (Recommended)".** So the page load keeps the full power-on (dark, dot, line,
raster, log) and opens on the dark tube; the boot screen's text stays in the DOM, visually hidden; no CSS power-on before script.
Built: `BootScreen` is the `sr-only` name and line and nothing else (the cat is gone from it), the 1300 ms floor and `BOOT_MS` are
gone, and a no-animation case shows the dark tube until the desktop's code is there. The CI bound is moved to what real Chrome
observes (design.md, Boot, "What CI holds"): `e2e/boot.spec.ts` holds the first load's largest contentful paint under 4.5 s and
its first contentful paint after 0.5 s, and checks that no paint entry is the hidden text; Lighthouse's estimate stays at 1000 ms,
with CLS at 0 on both presets. (The prototypes above were of (a), (b) as (a)'s variant and (c); only (a) is built.)

## The words

The log, as the mockup prints it (this machine's values):

```
Jelly-OS 1.0 tty1

Memory      at least 16 GB
Processors  at least 8
Screen      1280 x 900
Clock       Thu Nov 26 2026 23:55:22
Jelly HD    files 21, directories 25
Projects    19: web 4, addons 11, engines 1, tools 3
Lab         gero 0.5.5

Starting up
```

| Line | Where it comes from |
| --- | --- |
| `Jelly-OS 1.0 tty1` | `banner()` in `app/core/shell.ts`, the shell's login's first line |
| `Memory` | `navigator.deviceMemory`, which the browser rounds down to a power of two and may cap, so the line says "at least" (Chrome reported 16 here, past the old cap of 8). Firefox and Safari have none: `-` |
| `Processors` | `navigator.hardwareConcurrency`, logical processors, which some browsers cap or lower, hence "at least"; `-` when there is none |
| `Screen` | `screen.width` x `screen.height`, CSS pixels |
| `Clock` | the visitor's clock, in the shell's `date` format (`now.toString().slice(0, 24)`) |
| `Jelly HD` | the file system as `app/core/fs.ts` builds it, walked node by node at boot: the numbers tick up as the walk goes and end at 21 files and 25 directories. The only count on screen, and a real one |
| `Projects` | `PROJECTS` and `FOLDERS` (`app/core/projects.ts`), in the phone's folder tabs' order |
| `Lab` | `GERO_VERSION` (`app/lab/gero.ts`), as the Lab's info line prints it. It names the pinned runtime and says nothing about it being loaded, which it isn't |
| `Starting up` | the boot screen's own line |

No line says OK, passed or done: nothing is tested, so nothing claims to be. No memory test counts up to a number a test didn't
produce. The machine's values are read once, when the boot starts, shown in the tube and nowhere else: nothing is sent or stored
(the privacy notice is about the contact form and needs no change). Labels are plain system words; the rest are the OS's own names.

## When it plays

- **A page load**: once per visit in a tab, with nothing stored. It used to set `jelly-os:booted` in `sessionStorage`; the mentions
  légales' research found the CNIL's consent exemptions don't clearly cover a flag that is no choice of the visitor's, and the user
  chose "Replace it, no storage (Recommended)". `policy.ts` reads the load instead: Navigation Timing's type (a reload, Back and
  Forward play none, a reload mid-boot included) and the Navigation API's index of the page among the site's own run of entries in the
  tab (0 plays: a fresh tab, a new tab from a link, a link from another site; a later page of the site in the same tab plays none).
  Without the Navigation API a referrer on the site makes a later load. The case the browser can't tell without storage: a tab that
  left for another site and comes back by a link or an address plays it again, and without the API a new tab opened from the site's
  own link plays none. The user's answer on that trade-off: "Accept it (Recommended)". A tab the browser restores or duplicates
  reports a move back, and plays none. A prerendered page (the browser's guess at the next address) has a history of its own until
  it is shown, so `layout.tsx` holds the dark tube and decides at `prerenderingchange`. A later load shows the dark tube until the
  desktop's code is there.
- **Restart** and the shut-down screen's click: every time.
- **A window widened past 768x520** (the layout crossing to the desktop): no boot, the dark tube until the desktop is there. A resize isn't
  a start.
- **The desktop's chunk failed**: the layout falls back to the phone's page at once, as today, whatever the boot was showing.
- **Reduced motion**: none of it. The desktop shows as soon as it is ready, on a page load and on Restart
  (where the boot screen shows at once and the desktop follows). The flicker rule is unchanged.

## Skip, focus, screen readers

- Any key or click skips, at any point after hydration: `keydown` (a lone Shift, Control, Alt or Meta doesn't count, so browser
  shortcuts don't skip by accident) and `pointerdown` on the document, listened to only while the boot plays. Nothing is
  `preventDefault`ed. A skip ends the animation; the desktop then shows as soon as its chunk is there, and until then the held log does (the dark tube, never the boot
  screen). A key before hydration does nothing: there is no script yet, and the boot then plays.
- The boot takes no focus and has nothing focusable, so it traps nothing; the desktop takes the focus as it does today.
- The boot screen stays mounted underneath the whole time, untouched, so the page's `h1` stays `Jelly-OS 1.0` in the accessibility
  tree. The log and every effect layer are `aria-hidden="true"`, with no live region: a screen reader hears the OS's name, not the
  lines.
- The warm-up has one brightening as the raster opens (and one as it closes on Restart): one flash, well under WCAG 2.3.1's three
  a second, and none under reduced motion.

## Sound

Nothing can play during a page load's boot: the `AudioContext` is only made by a click or a key (design.md, Sound), and a first load
has had none, so the page-load boot is silent by design, sound on or off. (`playCue` never makes the context, so it says nothing
without one.)

`post` is the one new cue: a short beep (a square at 1175 Hz with a triangle an octave below, 70 ms, the synth's usual envelope),
played when the log prints `Starting up`, with sound on and the audio woken by an earlier click or key (so, in practice, on Restart,
where the menu's click woke it; the rising tone plays then as ever). A skipped boot doesn't play it. A CRT's power-on whine or a
degauss thump would be the most authentic sounds and the worst ones: a 15 kHz whine is painful for those who hear it, and a thump
needs noise, which the synth (square and triangle tones) doesn't make. Neither is used.

## How it fits the layout and the prerender

- **The prerender doesn't change.** Every page still prerenders the phone's page and the boot screen (now the dark tube, its name as hidden text), and the CSS picks one
  before any script. No-script screens still get the phone's page. Nothing the boot shows is in the HTML: it is client-only and
  mounts after hydration, so the server snapshot (`unknown`) renders exactly what it does today and hydration can't mismatch.
- **Its code is a chunk of its own** (`app/os/boot/`, `boot-sequence-*.js`), started with the desktop's at `layout.tsx`'s module level,
  on wide screens only and not under reduced motion, so phones never fetch it. If it arrives after hydration the dark tube
  holds until it does, then the power-on.
- **`layout.tsx`**: a `sequence` state (`load` or `restart`) mounts `BootSequence` as the last child of the tube, so it keeps its place
  whichever of the boot screen, the shut-down screen and the desktop shows under it. The boot phase ends when the sequence calls
  `onDone` (it ran out, or a key or a click skipped it) instead of at `BOOT_MS`, which stays for the loads that don't play one. The
  desktop still shows only when both the boot is done and its chunk is there. A page load's decision (`policy.ts`) is taken once,
  so a StrictMode double effect can't decide twice. Restart keeps the desktop (or the shut-down screen) mounted for the picture
  closing, and swaps it for the boot screen at `onCovered`, when the tube is dark; a skip before that calls `onCovered` first. A
  second Restart while one plays is ignored. Without the boot's code loaded, or under reduced motion, Restart is as it was.
- **In the tube**, over the boot screen and under the CRT's scanlines (`.boot-fx`, `z-index` 9500 under the overlay's 9999, taking no
  clicks): an opaque cover, two bars closing the picture, the log (one block of inline text, `aria-hidden`), a brightness layer
  clipped to the raster's band, and the beam. The effects hold no text; the picture opens and closes by bars and a `clip-path`,
  never by scaling. For 0.7 s after the raster opens the log's glow is wider (`0 0 8px` settling to the usual `0 0 2px`).
- **Driving it**: one `requestAnimationFrame` loop sets the time since mount and `bootFrame(timeline, t)`, a pure function (the
  mockup's `render`), says what the layers show; `data-boot` on the layer names the phase. Playwright's clock fakes
  `requestAnimationFrame` and `performance.now`, so the e2e test steps it.

## Superseded: LCP on the boot screen's `h1`

The sections below this one (Lighthouse and the LCP probe) were written when the first paint was the boot screen and its `h1` the
largest contentful paint. The user then chose the dark first paint ("(a)", above), so that no longer holds: see design.md, Boot, for
what is held now. What still applies from them: the log is one block of inline text (never a block per line), the effects hold no
text, the cursor is a new element for each place it stands, and CLS is 0.

**Measured with (a) built** (`pnpm lighthouse:desktop` and `pnpm lighthouse`, three runs each of `/`, `/projects/hundo`, `/contact`;
a first load in a fresh profile, so the boot plays): desktop performance 0.96 on all three, accessibility, best practices and SEO 1.00,
FCP 0.25 to 0.29 s, LCP (the throttled estimate) 0.74 to 0.76 s, SI 1.9 s, TBT 0, CLS 0; phone `/` and `/contact` 1.00, `/projects/hundo`
0.92 (LCP 3.4 s, a screenshot, which the boot doesn't touch), CLS 0. In real Chrome, unthrottled: FCP 1.1 to 1.2 s, LCP 3.3 s.
`e2e/boot.spec.ts` holds the observed ones (LCP under 4.5 s, FCP after 0.5 s, no paint entry in the hidden text, CLS 0).

## Lighthouse: LCP, CLS and the score

Before the boot (Lighthouse's desktop preset, `/`): FCP 0.2 s, LCP 0.2 s, SI 1.0 s (0.97), TBT 0, CLS 0, performance 1.00.

Measured with the boot built (`pnpm lighthouse:desktop`, three runs each of `/`, `/projects/hundo` and `/contact`; the boot played in
each, a fresh profile, each load a first visit): performance 1.00, accessibility, best practices and SEO 1.00, FCP 0.2 to 0.3 s, **LCP
0.2 to 0.3 s** (the boot screen's `h1`, render delay under 70 ms), SI 0.5 s, TBT 0, **CLS 0**. The phone preset (`pnpm lighthouse`)
never shows the desktop or fetches the boot: `/` and `/contact` 1.00, `/projects/hundo` 0.93 to 0.94 with LCP 3.1 s, a screenshot,
which the boot doesn't touch.

The first build had CLS 0.0006 to 0.0007 on every page (over the bound of 0): the blinking cursor, one `span` moving right as the
text grew, was counted as a layout shift. The cursor is now a new element for each place it stands (`key` by the text's length), and
nothing that was on screen moves. The cut to dark didn't move LCP or CLS.

Lighthouse 12 (in `@lhci/cli` 0.16.1) weighs FCP 10%, SI 10%, LCP 25%, TBT 30% and CLS 25%. A boot that leaves FCP, LCP, TBT and CLS
where they are can only cost Speed Index, so performance stays at 0.9 or more however long it runs (0.9 + 0.1 x SI's score). If LCP
moved to the log, it wouldn't: with LCP at 1.2 s and a 4 s boot, the desktop preset scores about 0.89.

**LCP.** Chrome sizes a text block by its first paint and never re-measures it. So the log is one block, its first painted text
is one character (the banner types out), and every later line is inline text inside it (spans and line breaks, never a block
per line); the boot screen's `h1`, painted first and never touched, stays the largest contentful paint. Probed in the real Chrome
(`.cache/boot/lcp-probe/`, a 12-character `h1` at first paint and the log's lines 600 ms later):

| How the lines are written | LCP entries | CLS |
| --- | --- | --- |
| a `div` per line | the `h1` at 40 ms, then each wider line up to the last at 1100 ms | 0 |
| one block, its first text short, the rest appended inline | the `h1` only | 0 |
| one block in the page from the start, empty, its text written later | the `h1` only | 0 |
| one block whose first text is a long line | the `h1`, then the block at 620 ms | 0 |
| a dark cover, then one block typed a character at a time (what is built) | the `h1` only | 0 |

The effect layers hold no text and no image, so they are never candidates. An e2e test keeps it (the last LCP entry after the boot is
the boot screen's `h1`, and no layout shift), and `lighthouserc.desktop.json` holds LCP at 1000 ms.

**CLS.** Nothing that was on screen moves: the boot screen is never touched, the log sits in an absolutely positioned layer at
a fixed top-left and only grows downwards into empty tube, the effects are `clip-path` and opacity, the cursor is a new element
wherever it stands, and the log fits the smallest tube (11 lines of 24px in a 520px screen), so it never scrolls. The wrapper is a
screen tall from the first paint, as today. Probed: 0 in every case above, and 0 in Lighthouse on all three pages.

**TBT**: one small frame function on `requestAnimationFrame`, no long task.

`lighthouserc.json` and `lighthouserc.desktop.json` gain `cumulative-layout-shift` at `maxNumericValue` 0, and the desktop one
`largest-contentful-paint` at `maxNumericValue` 1000, so a change that moves LCP onto the log fails CI before it costs the score.

## Phones

No boot. The phone's page is a document: its first paint is its content, its CRT layer is fixed over a page that scrolls, and a
boot in front of it would hide the content a phone visitor came for and cost the phone preset's LCP (4x CPU throttling, the
mobile thresholds). If the user wants something on phones, the one thing that costs nothing is a raster sweep over the page as it
is (a bright band passing down once, 0.5 s, the text visible all along, none under reduced motion); it would be a task of its own.

## Tests

- **Unit** (`app/os/boot/boot.test.ts`, `boot-sequence.test.tsx`): the lines from the facts (`-` for a missing value; memory under 1 GB
  in MB; the clock in the shell's `date` format; the banner equal to the shell's own; the walk's totals computed from `HOME`; the
  projects and the Lab from their data; no line saying OK or passed); the script (the first painted text is one character, the
  count rewritten in place, 2164 ms); the timelines (3124 and 3644 ms); `bootFrame` at chosen times (each phase, the closing picture,
  the settling glow, the end); the policy (each kind of load, with and without the Navigation API, the trade-off's case included, and nothing written); the
  component (hidden from screen readers, nothing focusable, the page's `h1` stays, one block of inline text, the phases and the total
  on a fake clock, `onCovered` and `onDone` once each, the beep once, a key or a click skips, a lone modifier, a shortcut, a held key and an
  event from before it mounted don't, nothing listens once unmounted). The layout (`app/os/layout.test.tsx`): a first load stores
  nothing, a later one plays none; a prerendered page plays nothing until it is shown, then decides by the index it has once shown.
- **Stories** (`boot-sequence.stories.tsx`): the layers at the moments the sequence passes through (the picture closing, a dot, a
  line, the raster opening, the log's banner, the walk and its end), each under every phosphor, so the story
  tests' axe runs on them.
- **E2E** (`boot.spec.ts`): a first load goes dark, on, log, desktop, by the page's clock, with its phases in order; the layer
  is `aria-hidden`, holds nothing focusable, and the page's `h1` is there all along; a key and a click skip; a reload in the same
  tab doesn't play, nor does a full load of another page of the site or Back from another site, while a new tab from the site, a
  link from another site and a tab that left and came back by a link do, and nothing is stored; the last LCP entry is the boot screen's `h1` and no layout shift; reduced motion plays none of it, on a load or on
  Restart; Restart (and the shut-down screen's click) closes the picture, goes through the phases and comes back to the desktop with
  its windows closed, a key skipping it; a phone has none and never fetches its code. The other specs start as a later load in their
  tab (`fixtures.ts`: the page opens `/robots.txt` first), so they don't each wait for a boot; the two that restart skip it with a key.
- **Lighthouse**: both presets, with `cumulative-layout-shift` at most 0 and, on the desktop's, `largest-contentful-paint` at most
  1000 ms added to `lighthouserc*.json`.

## design.md and plan.md

Changed in the same commit: design.md gains a Boot section (the sequence, when it plays, the skip, screen readers, the layers, the
log's lines and their sources, the LCP rule) and touches Screen (the glow's one exception), Desktop (Restart, the boot screen),
Sound (`post`) and Keyboard and motion; plan.md's Decisions gain a Boot line; the README names `os/boot/` and `boot.spec.ts`.

## Where the plan pushed back on "real old school"

Written before the user answered; the user chose A knowing the first of these.

- **The tube warming up from dark on a page load.** It's the most old-school part and it fights the site's rules. The first paint
  has to be the still boot screen (LCP, the prerender, crawlers, screens without script), so a warm-up from dark can only start
  after hydration, by switching off a screen the visitor is already looking at. On a slow line that's a second of `Starting up`,
  then dark, then the warm-up. Put the tube cycle on Restart, where the visitor asked for a restart and nothing is measured.
- **Counting memory up.** The classic memory count would show numbers no test produced. The log prints what the browser reports,
  once, and says "at least" because that is all it knows. The one count on screen is the file system, walked for real.
- **OK and PASSED.** Nothing is tested, so no line claims a result.
- **Length and frequency.** A portfolio's visitors come for the work, often from a link to a project page. Every load, or a long
  boot, is patience spent on every visit. Once a tab, skippable at any point, about 2.4 s, and the full cycle on Restart.
- **Degauss wobble, a curved or rolling picture, the flyback whine.** They warp the text or hurt to hear. None of them.
