# Plan

Jellycat Studio's portfolio is a made-up operating system, Jelly-OS, on a phosphor CRT. On a computer it is a desktop: a menu bar,
icons, windows, and a shell (a prompt, commands, a two-pane browser) as its Terminal app. On a phone it is a page in the same
phosphor that scrolls like any site: a header, the projects by folder as cards, a page per project with its README. Both read the
same project data ([phone-plan.md](phone-plan.md) has the phone's record).

The mockups that settled the look are in [`mockups/`](../mockups) (`pnpm` isn't needed: open them in a browser, or start the
`mockups` server in `.claude/launch.json`). `phosphor-desktop.html` and `phosphor-phone.html` are the reference, and
`phosphor-shell.html` for the Terminal's shell; `win95-desktop.html` was the alternative, kept for its record.

## Decisions

- **Look**: a monochrome phosphor CRT (green by default, amber and white as settings). Our own OS: no Fallout, Vault-Tec, RobCo or
  Pip-Boy assets, no Apple or Microsoft logos, fonts, icons or sounds. [design.md](design.md) has the rules.
- **Desktop on computers, a page on phones.** One layout per kind of screen, chosen by screen size (768x520), not two sites. While
  a text field has the focus the layout holds, so a tablet whose browser shrinks the page for its keyboard keeps the desktop.
- **Real pages**: every project has its own URL, prerendered to HTML at build time (React Router's `prerender` with `ssr: false`),
  so search engines and link previews read real text. The text on screen is HTML, never pixels in a canvas.
- **Pages are page-first.** Every page prerenders the phone's page as its text (on `/projects/<slug>`, the project's facts and its
  README) and the desktop's boot screen; the CSS shows one before any script. A screen at least 768px wide and 520px tall mounts
  the desktop on the client; phones never download its code, the shell's included, and a screen without JavaScript shows the page.
  First paint is the end state: the typed login plays on `logout` and `exit` only, and nothing that changes between build and
  visit (the clock, "Last login", the date) is prerendered.
- **The URL follows the project**: `/projects/<slug>` while a project is open, `/` once it's closed.
- **CSP in the page**: the build hashes each page's inline scripts into a `<meta>` Content-Security-Policy; the header carries
  what a meta tag can't (`frame-ancestors`). Inline styles are allowed, as in hundo.
- **Screenshots stay in colour.** The phosphor look covers the OS; the work itself is shown as it is, in a viewer window on the
  desktop and a full-screen viewer on the phone, with the CRT layer still on top.
- **Copy**: facts from each project's own repository: its README, or its code where the README is stale. No taglines, jokes,
  invented numbers or statuses. An unknown fact is written `-`.
- **Projects**: 19, in four folders (web, addons, engines, tools). A project's Link is its own site and its Source its public
  repository, else `-`. [phase-1.md](phase-1.md#the-users-answers) has the list.
- **Each project has a README**: a few hundred words for a professional reader on what it is, how it's built and how it's
  checked, every fact from its own repository, in a small Markdown subset. A project is a directory holding it
  ([phase-1.md](phase-1.md#a5-project-write-ups-prose)).
- **Stack**: hundo's tools in one package: React 19, React Router 8 (framework mode), Vite 8, Tailwind 4, Vitest, Testing Library,
  Storybook 10, Playwright, Lighthouse CI, ESLint. Base UI and zustand come in with Phase 1's first components, satori (the link preview images) with Phase 2. Vitest and its
  browser packages move together to one exact version, as the React Router packages do.
- **Hosting**: Vercel, team `jellycat`, a preview per pull request. The site launches on jellycat.fr, the apex canonical and
  `www` redirecting to it. The address on the site is max@jellycat.fr, and the contact form writes to it.
- **The Lab is a desktop window only** (no address, no phone version): it runs gero's own `gero.wasm` and twelve sample programs,
  a same-origin copy fetched at build from a pinned gero release and checked against pinned SHA-256s, never vendored. It runs on
  the main thread in slices, with a cap of steps and of output, and no worker. The phone's home links to Gero Lab
  (gero-lab.vercel.app) instead. The Terminal's `gero` opens it; there is no `~/lab` directory.
- **CSP**: `'wasm-unsafe-eval'` joins `script-src` on every page, for the Lab's module; it allows WebAssembly and nothing else.
- **Every page is listed once**, in `app/core/pages.ts`, with its address, title and description: the meta, the prerender list,
  the sitemap and the link preview images read it.
- **Contact**: a prerendered `/contact` page on the phone, which opens the Contact window on the desktop. The form posts to a
  function in the same Vercel project (`api/contact.ts`), which sends one e-mail through Resend (sending from Ireland) to
  max@jellycat.fr, with the visitor as `Reply-To`, and keeps nothing. A privacy notice under the form, its words approved by
  the user. Against spam: a honeypot, two seconds, the server's checks and its `Origin` check, a Vercel Firewall rate limit;
  Turnstile only if spam gets through.
- **Link preview images**: one PNG per page, 1200x630, drawn at build with satori and sharp in the phosphor's look.
- **Boot**: the first load in a tab and every Restart play a start-up over the tube: dark, a dot, a line, the raster, a log of true
  facts (the visitor's own machine and the OS's own data, `-` where unknown), the desktop; 3.1 s from the hydrated
  page, 3.6 s from a Restart, any key or click skips, none under reduced motion, none on phones. The first paint is the dark tube (the
  boot screen's text is in the page, visually hidden), Lighthouse's CLS is held at 0 in CI and the observed LCP (3.3 s) under 4.5 s in e2e. [boot-plan.md](boot-plan.md) has the
  decisions; [design.md](design.md) the rules (Boot).
- **Sound**: generated in the browser (oscillators, no audio files), a few system sounds, and no `AudioContext` before a click or a
  key. Off by default at first; on by default since 1 Dec 2026, at the user's word ("sound should be enabled by default"), a saved
  choice still winning.
- **Languages**: English and French, the user's words of 30 Nov 2026 ("Do a proper full translation using i18n"). One address per
  page, served in the visitor's language at Vercel's edge (the `jc-lang` cookie, else the browser's first language, else English), each
  page in one language from top to bottom, a switch in the menu bar, the Control Panel, the phone's header and sheet and the shell.
  Our own typed dictionaries, French required everywhere. The shell's paths and commands and the addresses stay English, as names.
  [i18n-plan.md](i18n-plan.md) has the decisions and the waves; [design.md](design.md) the rules (Languages).

## Phases

### Phase 0: groundwork

The harness, the scaffold, CI, the Vercel config and these docs. The GitHub repository and the Vercel project are created on the
user's go.

### Phase 1: the OS (launchable)

[phase-1.md](phase-1.md) splits it into tasks, with their order, files and checks.

- The shared core: project data, the file system built from it, the shell's commands, the phosphor themes, the CRT layer.
- The desktop: menu bar and menus, windows (move, resize, collapse, zoom), icons and folders (by icon, by name), each project's
  Info window and README, the studio's Readme, Control Panel, the screenshot viewer.
- The shell: login, prompt, completion, history, clickable names, `browse`. The same shell is the desktop's Terminal.
- A page per project, its title and description, a sitemap.
- Accessibility (keyboard, screen readers, reduced motion), Lighthouse at 100 on accessibility, best practices and SEO.
- Story tests: every story rendered in Chrome under each phosphor and checked with axe (Storybook's Vitest addon), in `pnpm test`.
- A Content-Security-Policy that allows React Router's inline hydration script by hash.
- Launch on the domain.

### Phase 2: make it alive

Done. [phase-2.md](phase-2.md) split it into tasks, which landed on a release branch, `phase-2`, and reached `main` in one
fast-forward.

- The Lab: a Gero program running on `gero.wasm`, fetched the way gero-lab fetches it, plus a pinned hash; the desktop's only.
- `gero` in the Terminal: it opens the Lab, and `gero run <program>` runs one there.
- A contact form that relays to an inbox, with a privacy notice; nothing is stored on the site.
- Link preview images.
- Sound, generated in the browser, off by default (on by default since 1 Dec 2026).

### i18n: the site in French

[i18n-plan.md](i18n-plan.md) split it into waves, which landed on a release branch, `i18n`; `main` fast-forwards to it once the user
has read all the French on the preview ([its status](i18n-plan.md#status-1-dec-2026)).

### Phase 3: extras

[phase-3.md](phase-3.md) splits it into tasks, which land on a release branch, `phase-3`, and reach `main` in one fast-forward, as
Phase 2's did. The user answered its questions on 1 Dec 2026, every one as recommended, Bitmap's included ([the
answers](phase-3.md#the-users-answers)).

- A log fed from GitHub: a line per project's repository per day with a `feat` or `fix` commit, and its releases with a version tag, read
  at build and rebuilt daily; a Log window, `git log` in the Terminal, the latest lines on the phone's home.
- A small original game, Sectors: write every free sector of a disk in one stroke, a Gero program on gero.wasm and a small device of
  our own, in a desktop window.
- Bitmap, a paint app the user added after the answers ("We should add Paint too"): a 128x96 1-bit bitmap drawn as SVG, a path per
  row, so nothing is drawn into a canvas; Pencil, Eraser, Line, Box, Fill, six patterns, Undo and New; Save as PNG and Copy, nothing
  kept; a desktop window from Jelly HD and the Terminal, with no desktop icon.
- Hidden things to find: `dmesg`, `uname -v`, `uptime`, About's credits, the phone's About, type-to-select.
- gtx-16 carts are not in Phase 3: gtx-16 has no web build (read on 1 Dec 2026). They come back once gtx-16 is public, with the web
  export its spec plans (§8.5) and a cart beyond its example.

## Still to decide

The user answered phase-1.md's questions on 19 Nov 2026 ([the answers](phase-1.md#the-users-answers)). Nothing is left to decide
for Phase 1. The user answered phase-2.md's on 22 and 26 Nov 2026 ([the answers](phase-2.md#the-users-answers)); nothing is left
to decide for Phase 2. The user answered phase-3.md's on 1 Dec 2026 ([the answers](phase-3.md#the-users-answers)); nothing is left
to decide for Phase 3. Hundo's Link is hundo.quest, which serves
([checked on 20 Nov 2026](phase-1.md#still-open)).
