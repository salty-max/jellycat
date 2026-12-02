# Jellycat Studio

The studio's portfolio: Jelly-OS, a made-up operating system on a phosphor CRT. A desktop on computers, a page in the same
phosphor on phones, one page per project. [docs/plan.md](docs/plan.md) has the decisions and the phases, [docs/design.md](docs/design.md) the design rules.

## Layout

- `app/`: the site. `root.tsx` is the page shell and draws the OS on the home, project and contact pages (`os/layout.tsx`: the phone's
  page under 768x520, the desktop from there, held while a text field has the focus), `routes.ts` the routes, `routes/` one
  module per route, `os/` the OS's parts (`os/phone/` the phone's page and its two dialogs, the viewer and the Control Panel's
  sheet; `os/boot/` the boot animation; `os/desktop/` the desktop, whose Terminal is the shell, `os/shell/`; `os/contact/` the contact form, one component in
  the Contact window and on the `/contact` page; `os/legal/` the legal notice, its window and the `/legal-notice` page; `os/game/` Sectors' window; `os/bitmap/` Bitmap, the paint app: its 128 by 96 1-bit model and tools, its
  window with the surface drawn as an SVG path a row, and its PNG encoder, a chunk of the desktop's loaded when it opens), `app.css`
  Tailwind and the phosphor tokens.
- `app/i18n/`: the two languages ([docs/i18n-plan.md](docs/i18n-plan.md)). `locale.ts` is how a page gets one (the root loader's,
  from the build's request; the switch's, `setLocale`, which writes the `jc-lang` cookie), `text.ts` the typed pairs of words a surface
  keeps beside its code (`texts(en, fr)`, `useText`), `common.ts` the words several surfaces say, `format.ts` dates and numbers,
  `drawn.ts` the characters VT323 draws, which the tests hold every word to.
- `app/core/`: what both layouts read. `projects.ts` is the project data (every fact from the project's own repository, its
  README or its code where the README is stale, a link perhaps from its GitHub homepage field, an unknown fact `-`; each
  description and picture's alt with its French beside it, `fr`, which the compiler requires),
  `studio.ts` the studio's Readme's lead and `contact.txt` in each language, `studio-readme.ts` the Readme's rest (`app/content/studio.md`,
  and `studio.fr.md` in French), read with the page, `site.ts` the OS's name and the site's address, `pages.ts` every page with
  its address, title and description (the routes' meta, the prerender list and the sitemap read it), `readme.ts` the
  projects' READMEs, each a chunk of its own, loaded and parsed on first use, `contact.ts` the contact form's fields, limits and
  validation (the form and the function both read it), `contact-handler.ts` the function's handler, `privacy.ts` the form's
  privacy notice and `legal.ts` the mentions légales (the publisher's facts, the host, a notice per language).
- `api/`: `contact.ts`, the Vercel Function the contact form posts to, a thin wrapper around `app/core/contact-handler.ts`
  ([Hosting](#hosting)). `scripts/serve.mjs` and `pnpm e2e` don't run it: `e2e/contact.spec.ts` stubs it.
- `app/content/readme/`: one README per project, `<slug>.md`, in a small Markdown subset (one `#` title, `##` headings,
  one-line paragraphs, one-level `- ` lists, code spans, links to `https://` or `/projects/<slug>`); `readme.ts` refuses
  anything else, naming the file and line. Every README has its French, `fr/<slug>.md`, in the same subset, with `fr/<slug>.sha256`, the
  hash of the English it was translated from (`shasum -a 256 app/content/readme/<slug>.md`, the hex alone): an English README
  that changes fails `readme-fr.test.ts` until its French is read again and the hash written anew. `app/content/studio.md` is the
  studio Readme's rest, in the same subset without a title.
- `app/lab/`: what the Lab runs on (its window is `app/os/lab/`: the window and its picker, the editor and the output pane, a chunk
  of the desktop's loaded when it opens). `gero.ts` is the pin of the gero release (tag, version, the two assets' names and
  SHA-256s), `module.ts` the typed binding over `gero.wasm` (ported from gero-lab, its MIT notice kept), `run.ts` the run (built,
  loaded into a VM, stepped in slices on the main thread, with a cap of steps and of output), `samples.ts` the twelve programs'
  manifest and its one fetch, `use-gero.ts` the hook the window uses.
- `app/game/`: Sectors (its window is `app/os/game/`, a chunk of the desktop's loaded when it opens), a Gero program on the Lab's `gero.wasm` and a text device of our own. `sectors.gr` is the program and its
  twelve disks, `device.ts` the device (a 40 by 14 screen at `$8000`, an attribute a character at `$8230`, the keys, the pointer,
  the step counter, "screen ready", the cue and the load command at `$FE00` to `$FE07`, the state the window words from `$FE10`),
  `run.ts` the game (built when it opens, a turn for each input, stepped until the screen is ready, with a cap), `solutions.ts` a
  stroke for each disk and `player.ts` the headless player the tests drive.
- `public/`: files served as they are: the favicon, and `screenshots/<slug>/`, each project's pictures as AVIF and WebP, which
  `projects.ts` lists with their alt text and size. `public/gero/` is not in git: the build puts gero's module and programs there
  ([Build](#build)).
- `branding/`: the approved cat's canonical vector paths, mark and wordmark SVGs, print and screen PNGs, browser icons, typeface
  and visual guide. `app/brand/` renders those paths in the site; `pnpm branding` rebuilds the exports and public browser icons.
- `e2e/`: Playwright tests against the production build, accessibility included: axe on whole pages (`axe.spec.ts`), the main
  screens' accessibility trees (`aria.spec.ts`), every app opened and closed with no mouse (`keyboard.spec.ts`), every tab stop's
  focus seen on screen (`focus.spec.ts`), the contact form (`contact.spec.ts`, with `/api/contact` stubbed), the Lab
  (`lab.spec.ts`), sound (`sound.spec.ts`), the boot animation (`boot.spec.ts`; the other specs start as a later load in their tab, `fixtures.ts`) and reduced motion (`motion.spec.ts`). The shell's tests (`browse.spec.ts`, the typed
  login) run in the desktop's Terminal; the phone's pages, viewer and sheet run on the phone project, with the real Esc.
- `.storybook/`: Storybook, with a phosphor switch in its toolbar.
- `__mocks__/`: Vitest's mock of zustand, which puts every store back to its first state after each test and story.
- `scripts/`: `serve.mjs` (the preview server), `look.mjs` (a mockup and a story side by side), `csp.ts` (the build step that
  writes each page's Content-Security-Policy), `og.ts` (the build step that draws each page's link preview image),
  `gero-assets.mjs` (fetches gero's module and programs from the pinned release) and `screenshots.mjs` (the projects' pictures:
  the web apps' live sites opened logged out in the system Chrome at a desktop and a phone size, or a picture taken by hand with
  `--from`, written to `public/screenshots/`; run by hand, never by the build).
- `mockups/`: the HTML mockups that settled the look, and beside Phase 3's the script that draws it (`phase-3-src/`) and the bench
  that chose Bitmap's surface (`phase-3-bench/`). Not part of the build, nor linted or typechecked.
- `docs/`: the plan and the design rules.
- `harness/`, `harness.toml`, `.claude/`: the git hooks, the task board and the review helpers sessions work under
  ([CLAUDE.md](CLAUDE.md)).

## Scripts

You need Node 22.22.2 or later on 22, 24.15 or later on 24, or 26 (the packages' own floor; CI uses 26), and pnpm
(the version is pinned in `package.json`). The harness's hooks need [bun](https://bun.sh).

```bash
pnpm install
```

```bash
pnpm dev
```

```bash
pnpm check
```

`pnpm check` runs lint, typecheck, the tests and the build, as CI's first job does. The tests are Vitest projects: `unit` (jsdom)
and `stories:green`, `stories:amber` and `stories:white`, which run every story headless in the system Chrome, once per phosphor,
and `stories:fr`, every story once more in French on the green phosphor, with axe failing the run on a violation. The others:

- `pnpm e2e`: builds, serves `build/client` on port 4173 (`scripts/serve.mjs`), and runs Playwright on a desktop and a phone
  viewport in the system Chrome. It serves on 127.0.0.1 and only tests that server, never whatever else answers on port 4173
  (another worktree's run, a `pnpm preview`, another project's `vite preview`): when it can't have the port, it fails once the
  build is done. The `i18n-*` specs open the site in each language and find nothing of the other: `e2e/i18n-words.ts` holds every
  word the site says, `e2e/i18n-sweep.spec.ts` loads every address, and each surface's spec walks its windows and states.
- `pnpm lighthouse`: Lighthouse CI on `build/client` (run `pnpm build` first) with the phone's preset, held to `lighthouserc.json`;
  `pnpm lighthouse:desktop` the same pages on Lighthouse's desktop preset, held to `lighthouserc.desktop.json`. Both want 100 in
  accessibility, best practices and SEO, 0.9 in performance and a layout shift of 0; CI runs both. The desktop preset's largest contentful
  paint is held to 1000 ms there, which is Lighthouse's throttled estimate: the first load's boot makes the observed one about 3.3 s,
  which `e2e/boot.spec.ts` holds to 4.5 s in real Chrome (design.md, Boot). `pnpm lighthouse:fr` and `pnpm lighthouse:desktop:fr` run
  the same pages in French (`lighthouserc*.fr.json`): Lighthouse's own server can't apply `vercel.json`'s routes, so
  `scripts/french-dist.mjs` first copies the build with the French files at the English paths, as the edge serves them, and the runs
  read that copy (`scripts/serve.mjs` would do, but it doesn't compress, and the throttled scores would compare sizes, not pages).
- `pnpm storybook`: the component stories on port 6006.
- `pnpm preview`: serves the production build the way Vercel does (`scripts/serve.mjs`): `vercel.json`'s routes first (it reads
  them itself, through `scripts/vercel-routes.mjs`: the language each page is served in, the redirects, the headers), then a file at
  its path or a folder's `index.html`, then the routes' error phase and `404.html` with a 404 status for anything else. It exits by itself once a process above it is gone (a probe
  started through a wrapper and left running doesn't pile up); `SERVE_DETACH=1` keeps it running past its starter.
- `node scripts/look.mjs`: screenshots a mockup's frame and a story at 652x480 and 1:1, and writes them side by side, with 4x crops,
  to `.cache/look/`. It starts its own mockups server and Storybook on free ports. `--mockup`, `--selector`, `--story`,
  `--phosphor`, `--size`, `--crop` and `--name` change what it compares (by default the desktop mockup's `#jd` and the boot screen).
  It waits for the mockup's boot screen or typed login to end (`--boot keep` captures it); `--mockup-run` runs a script in the
  mockup first (`"A.readme()"` opens a window, `"page('hundo')"` the shell's project page); `--page /projects/hundo` compares a page
  of the build instead of a story (after `pnpm build`), and `--type 'ls\n'` and `--wait-for` bring the story or the page to a state.
  Chrome keeps its scroll bars (Playwright's `--hide-scrollbars` is dropped), so a look shows the 1-bit ones (on a system that always draws scroll bars, unstyled areas show Chrome's own too).
- `pnpm build-storybook`: the static Storybook, which CI builds too.
- `pnpm branding`: regenerate the approved logo kit and browser icons from `branding/source/mark.json`; see
  [the branding notes](branding/README.md). Run it after changing that source or the phosphor palette.

## Build

`pnpm build` writes a static site to `build/client`: an HTML file for each page in `app/core/pages.ts`, which
`react-router.config.ts` prerenders, and `404.html`, the not-found route prerendered once and moved there by the config's
`buildEnd` (which also deletes React Router's unused SPA fallback). Vercel serves `404.html` with a 404 status at any address with
no file (except under `/api`, where Vercel's built-in error route answers in plain text; the site's only server code is the
contact function, `api/contact.ts`, which README Hosting has), so a typo is a real 404 and not the app's shell. `build/server` is
only used during the build.

Every page, `/404` included, is prerendered again in French, under `build/client/_fr/` (`scripts/french.ts`, in `buildEnd`): the same
two requests React Router's prerender sends (the page's data, then its HTML), sent to the server build with the `jc-lang=fr` cookie,
so the root loader gives French. `vercel.json`'s routes serve those files at the page's own address to a visitor whose cookie, or with
no cookie whose browser's first language, is French, and the French 404 at an address with no file; `/_fr/` itself is refused. The
build stops if a page's French HTML is missing or isn't `lang="fr"` ([docs/i18n-plan.md](docs/i18n-plan.md), 1).

The same `buildEnd` writes `sitemap.xml` (every page in `app/core/pages.ts`, the home page and a page for each project, on
`SITE_URL`) and `robots.txt` (everything allowed, the sitemap named). `/projects/:slug` is prerendered for each project; its
loader awaits the project's README at build, and a slug with no project throws a 404 that the root `ErrorBoundary` draws as the
not-found screen.

Each page in `app/core/pages.ts` also gets a link preview image, drawn by `scripts/og.ts` in `buildEnd` before the policy step: a
1200x630 PNG at `og/index.png` for the home page and `og/<path>.png` for any other (`og/projects/hundo.png`), and the French under `og/fr/`, the file the page's
`og:image` names (`pageMeta` in `app/core/site.ts` writes it, with its size, type and alt, `og:type`, `og:site_name` and
`twitter:card`). satori lays the image out from a plain object tree and draws VT323's glyphs as paths, since sharp's own text
rendering can't load the woff; sharp turns the SVG into a PNG with a 16-colour palette, each under 60 KB. A character VT323 has no
glyph for fails the build rather than being drawn in another font. The words come from `pages.ts`, `projects.ts` and `studio.ts`,
so a page added to the list gets its image with no change; the look is in `docs/design.md`, Link previews. `satori` is a
dev dependency at an exact version.

Each page carries its Content-Security-Policy in a `<meta http-equiv>`, written by `scripts/csp.ts` as the last step of
`buildEnd`, so `404.html` gets one too. React Router and React start each page with inline scripts (the hydration data, the module
imports, scroll restoration, React's streaming code), a different set on each page, and a static site has no server to add a
nonce. So the step hashes each inline script (the bytes between the tags) and lists the SHA-256s in `script-src`: those run, and
no other inline script does. The meta goes right after `<meta charset>`, before the first `<script>`, since a policy only covers
what the browser reads after it. The build fails when a page has no single place for it, or a script tag the step can't read. The
policy allows scripts, fonts, fetches and form posts from the site only, plus those hashes; styles from the site and inline ones
(a `style` prop needs nothing new); images from the site and `data:`; no plugins (`object-src 'none'`); `base-uri 'self'`.
`pnpm dev` runs without it. `e2e/csp.spec.ts` opens every page of the build in Chrome and fails on a violation, on a page that
doesn't hydrate, or on a policy that lets an inline script added after load run; it also feeds the step made-up pages that each of
its checks has to refuse.

`script-src` also carries `'wasm-unsafe-eval'`, which lets the page compile WebAssembly (the Lab's `gero.wasm`) and nothing else: no
`eval`, no inline script. It is on every page, since the desktop opens the Lab on any of them. The module itself is fetched from the
site (`connect-src 'self'`).

**Gero's module and programs.** The Lab runs `gero.wasm` and the twelve programs in `samples.json`, assets of a gero release.
`app/lab/gero.ts` pins that release: the tag (`v0.5.5`), the version the module reports, the files' names and their SHA-256s.
`pnpm gero` (`scripts/gero-assets.mjs`) downloads both from
`https://github.com/salty-max/gero/releases/download/<tag>/` into `.cache/gero/` once, checks each against its hash and copies them to
`public/gero/` (gitignored) as `gero-0.5.5.wasm` and `samples-0.5.5.json`, where the build serves them and the Lab fetches them from the
site's own origin. A download that doesn't match its hash fails the build, naming the URL and both hashes, and nothing of it is kept:
a release asset can be replaced after the pin was written, and a different module must not ship by accident. A cached file is hashed
again on every run and fetched again only when it no longer matches; a `5xx` or a dropped connection is tried three times, any other refusal (a `404`, say) once.
The version in the file names makes each one immutable (so a pin that changes a file's bytes must change its version), so `vercel.json` caches `/gero/*` for a year, in the `hit` phase as it does
`/assets/*`. pnpm runs no `pre` scripts, so `dev`, `build` and `check` call `pnpm gero` first, Vitest's `globalSetup` is the script
(the Lab's tests run the real module), and `ci.yml` runs it before the check job's steps and caches `.cache/gero/` on the pin. Stories
don't need it. So CI and Vercel need GitHub reachable at build.

**The build's facts.** `uname -v` and both Abouts say what the site was built from, and `scripts/build-facts.ts` works it out when
Vite loads its config, into one `define` (`__JELLY_BUILD__`, read by `app/core/build.ts`): the commit's short sha, from Vercel's
`VERCEL_GIT_COMMIT_SHA`, else GitHub Actions' `GITHUB_SHA`, else `git rev-parse HEAD`, else `-` (Vercel's checkout has no `.git`); the
time of the build, kept in the process's environment (`JELLY_BUILD_TIME`) so the client and the server bundles of one build agree; and
the credits, what the visitor's browser runs, each version read from its package in `node_modules`: React (`react` and `react-dom`,
which must be one version, or the build stops), React Router, Base UI and zustand with their licences, VT323 with
`@fontsource/vt323`'s (OFL-1.1, named `SIL Open Font License 1.1`), and gero at the Lab's pin with its licence (MIT, gero's
`LICENSE`). Not `isbot` nor `@react-router/node`, which run only at build. `vitest.config.ts` passes the same `define`, so the tests
and the stories see the real facts. Only the desktop's chunk and the phone's sheets' read them, so no page carries them.

To move to a new gero release: edit the pin (`GERO_TAG`, `GERO_VERSION`, and in `GERO_ASSETS` the two `sha256`s, which `shasum -a 256`
gives for the release's `gero.wasm` and `samples.json`; the file names follow the version), update `app/lab/expected.json` if gero's
`.expected` outputs changed, run `pnpm gero` (the older pin's files are removed from `public/gero/`) and `pnpm test`, and look at what
the Lab shows.

The React Router packages are pinned to one exact version together: pnpm holds back releases under a day old, and the three
packages have to match.

`vercel.json` serves `build/client` and sets the security headers. It uses `routes`, not `headers`, so a missing asset never gets
the year of cache: the year on hashed `/assets/*` is set in the `hit` phase, which only runs for a file that exists. A `headers`
rule matches by path alone and would put that year on the 404
([hundo's deploy notes](https://github.com/salty-max/hundo/blob/main/docs/deploying.md#pitfalls) have the side-by-side test).
`vercel build` writes the table Vercel will run to `.vercel/output/config.json`: Vercel adds its own error route to `/404.html`.

The `Content-Security-Policy` header in `vercel.json` carries only what a meta tag can't: `frame-ancestors 'none'`, with
`object-src 'none'` and `base-uri 'self'`. A browser applies both policies, so the header never names `default-src`, `script-src`
or `style-src`: it would block the inline scripts and styles the meta allows. `scripts/serve.mjs` sends `vercel.json`'s headers (it
applies its routes); Lighthouse CI's own server, the English runs', doesn't. On preview deployments Vercel adds its toolbar's script
from `vercel.live`, which the policy doesn't allow: a preview's console should show one CSP error and no toolbar (not seen yet:
every push so far went to `main`). Production has no toolbar. Allowing it would loosen every page's policy, production's included.

What the first production deploy answered (19 Nov 2026, `899e915`, whose `vercel.json` still had an error-phase `no-store` route
on `/assets`, removed since because it never showed): `/` 200; `/no/such/page` and `/assets/nope.js` 404 with the not-found page
and `public, max-age=0, must-revalidate`; a real `/assets/*.js` 200 with `immutable`; the security headers on all of them, 404s
included. Vercel installed with pnpm 11.18.0 (from `packageManager`) on Node 26.x.

## Hosting

Vercel project `jellycat` on the team `jellycat`, connected to `salty-max/jellycat`, production branch `main`, Node 26.x. Production is
<https://jellycat.fr>, the apex canonical; `www.jellycat.fr` redirects to it. The vercel.app address still serves, with its canonicals
pointing at jellycat.fr. A push to `main` deploys production; a push to any other
branch gets a preview. `engines` caps Node at 26 so a new major never arrives by itself.

The contact form's function is `api/contact.ts`, the only file in `api/` (Vercel makes a function of each file there), a wrapper
around `app/core/contact-handler.ts`; `app/core/contact.ts` holds the fields' limits both the form and the function check. It
takes a `POST` of JSON up to 16 KB from a page of the host it was sent to (its `Origin` must be `https://` and its own `Host`, so
the domain, the vercel.app address and a preview each pass), and sends one plain-text e-mail through Resend's HTTP API to
max@jellycat.fr, from contact@jellycat.fr, with the visitor's address as `Reply-To`: it can write to no one else. It answers `{
"ok": true }`, or `400` with the fields in error (or a form sent under two seconds after it opened), `403`, `405`, `413`, `415`,
`500`, `502` when Resend refuses or doesn't answer, and `503` when `RESEND_API_KEY` isn't set. A filled honeypot is answered as
sent and nothing goes. The key belongs in the Vercel project's environment variables, for Production and for Preview scoped to the
`phase-2` branch, never in a file; Resend sends only once `jellycat.fr` is verified there (the records Resend's dashboard
shows, at Gandi: a DKIM `TXT` on `resend._domainkey`, and two `CNAME`s, `send` and `rsend`), and refuses before that, which the function answers with a `502`. The function stores
nothing; it logs one line a request, the outcome and the status codes, never the name, the address or the message. Resend keeps a
sent e-mail 30 days on its free plan. The rate limit is a Vercel Firewall rule on `/api/contact`, 5 requests per 10 minutes
per IP, in the project's settings rather than in this repository. The key, the domain and the rule are set in those accounts (the rule
through Vercel's CLI), not by this repository. The key has been set since 26 Nov 2026, and the domain is in Resend's Ireland region
(`eu-west-1`). The rule is set: `contact rate limit`, published 26 Nov 2026 (a path equal to `/api/contact`, a fixed window of 600 seconds, 5
requests keyed by IP, `429` past them). The function's relative imports, and those of every file it loads, end in
`.js`: Vercel compiles them to ES modules that Node loads as they are, and Node resolves no relative import without its extension
(a test holds that). `scripts/serve.mjs`, `pnpm preview` and `pnpm e2e` serve files only and never run it.
