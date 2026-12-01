# i18n: the site in French and English

The user's words, 30 Nov 2026: "Do a proper full translation using i18n". They replace the earlier decision to keep the site in
English, which left one page in French: the mentions légales, with the English beside them. This plan says how the whole site
gets both languages: how a visitor gets theirs, the code that carries the words, what is translated and by whom, the switch, the
mentions page, the formats, the tests, and the order of the build.

## The user's answers

Relayed by the dispatcher, 30 Nov 2026, quoted where the user's words were given.

- **No mixing.** Each language names everything in its own words; every surface is checked for leftovers (menus, titles, the
  shell's file names, footer links, meta). [One language per page](#one-language-per-page) applies it.
- **The addresses:** "or you can just not translate the routes". One address per page, its English path, served in the
  visitor's language: the `jc-lang` cookie, else `Accept-Language`, else English. The user would rather not flash English at
  French visitors, so rewrites at Vercel's edge to a French prerender on the same address are preferred to a client-side switch
  after hydration, if Vercel supports them ([1](#1-one-address-the-visitors-language) has the findings and the pick).
- **The READMEs:** "Translate all (Recommended)".
- **The shell's names, 30 Nov 2026, relayed:** the shell's file and directory names stay English, as the addresses do
  (`~/README`, `~/projects/web/<slug>/README`, `~/legal-notice.txt`), and so do the commands, their arguments (`theme green`) and
  the system's names. The text a command prints is translated. The desktop's names (Projets, Lisez-moi, Corbeille…) are labels,
  so they are translated; the addresses and the shell's paths are names, like Jelly HD.
- **The mentions' address:** "/legal-notice (Recommended)". It is the page's one address, titled `Legal notice` in English and
  `Mentions légales` in French; `/mentions-legales` redirects to it.
- **The rest:** "Yes, as recommended (Recommended)": the language detected on every page (no address carries it), the `jc-lang`
  cookie (the mentions' storage line gains it; its words, approved, are in [5](#5-the-mentions-page)), our own
  typed dictionaries, the switch everywhere, the 404 in the visitor's language if the edge can serve it (else one file for both,
  [1d](#1d-the-head-the-sitemap-the-previews-the-404)), the shell's system names kept, and the `i18n` release branch, `main` moved once after the user has read all the French on the preview.

## Status (1 Dec 2026)

Every wave is on `i18n`, one commit each (wave 0's plan and S0's findings, then 1312e5d wave 1, 8b668a8 and 73da962 2a, 138cecd
2b, fb06d0d 2c, 1801474 3a, 8709ec1 and d3e9235 3b, c0df194 4a, 7d118f8 4b), and wave 5 closes it:

- The words several surfaces say are written once, in `app/i18n/common.ts`: Projects, Readme, Lab, Contact, a folder's count, Close,
  a README that didn't load, and a project's three window titles. The phone's viewer is named as the desktop's window is (`Hundo
  Screenshots`, `Captures d'écran de Hundo`). The key bars' `quit` stays the shell's: no other surface says it.
- French is required everywhere: the compiler refuses a dictionary, a project or a picture without it, the tests a README without it
  (`loadReadme` has no English fallback left), and no function defaults its language to English. VT323's characters are one set,
  `app/i18n/drawn.ts`.
- The no-mixing check covers every word the site says, everywhere: `e2e/i18n-words.ts` (every dictionary, the kinds and folders, the
  projects' prose, the studio's files, the notices, the pages' descriptions, the 19 READMEs), read by `e2e/i18n-sweep.spec.ts` on
  every address in both languages and layouts and by each surface's walk; and no `lang` but the switch's and gero's output.
- Left: the user reads all the French on the preview, then `main` fast-forwards to `i18n` on their go. The follow-up the user asked
  for after it (the opening composition's Terminal at 1280x720, 500x200, too short for `browse`) is moot since 1 Dec 2026: the desktop
  opens with the Readme alone, and the Terminal opened from its icon has its own 640x320, where `browse` shows both panes whole at
  1280x720 in either language (French's key bar on two rows, as at that width before).

## Where it stands (main df57a03)

- **Everything is English** except the mentions légales (`app/core/legal.ts`, `/mentions-legales`): French first, the English
  after it, each in its own `lang`. `<html lang="en">` is hard-coded in `app/root.tsx`.
- **French on the English site today**: the page's name `Mentions légales` (`LEGAL_TITLE` in `app/core/pages.ts`) in the cat menu,
  Jelly HD's item, the window's title, the phone's footer and the `h1`; the page's meta description; its address
  `/mentions-legales`; the shell's `~/mentions-legales.txt`. Nothing else (a sweep of `app/`, `scripts/` and `public/` for
  accented letters outside the legal files, 30 Nov 2026). `site.webmanifest` carries names only.
- **No library and no strings file.** The words are inline in components, apart from a few constants files (`studio.ts`,
  `pages.ts`, `projects.ts`, `privacy.ts` and `legal.ts`, `contact/state.ts`). The privacy notice already has its French
  (`PRIVACY_NOTICE_FR`), built from the same constants as the English.
- **Nothing uses `Intl`.** Both clocks build `HH:MM` by hand (24-hour, already right for French). `date`, the login's
  "Last login" and the boot's `Clock` line use `Date.toString()`, which is always English. English plurals are written by hand in
  six places.
- **Window titles are stored** in the window store when a window opens (`app/os/desktop/apps/launch.ts`), so a window open when
  the language changes would keep its old title unless titles are derived when drawn.
- **VT323 draws every French letter** (é è ê ë à â î ï ô û ù ü ç œ and their capitals), `«` `»`, the no-break space U+00A0, `’`,
  `–`, `—`, `€` and `…`, but **not U+202F**, the narrow no-break space that `Intl.NumberFormat("fr")` puts between thousands
  (read from `vt323-latin-400-normal.woff`'s character map with opentype.js, 30 Nov 2026). `scripts/og.ts` stops the build on a
  character the font lacks; the page would fall back to another font for it.

What carries words, by surface (counts are distinct strings, rounded, from a sweep of `app/` on 30 Nov 2026):

| Surface | Where | Strings |
| --- | --- | --- |
| Desktop | `app/os/desktop/**` (menus, icons, folders, Info, window buttons, alerts, Terminal app), `app/os/controls/`, `app/os/viewer/` | ~95 |
| Shell | `app/core/shell.ts` (help, welcome, errors), `app/core/fs.ts` (file and directory names), `app/os/shell/**` (prompt, pager, `browse`, the `open` card) | ~65 |
| Lab | `app/os/lab/**`, `app/lab/use-gero.ts`, `app/lab/run.ts` (gero's own compiler messages excepted) | ~15 |
| Phone | `app/os/phone/**` (home sections, project page, viewer, sheet, header, footer) | ~30 |
| Boot | `app/os/boot/facts.ts`, `script.ts`, `app/os/boot-screen.tsx` | ~15 |
| Contact | `app/os/contact/**` (labels, states, field errors); the notice is `privacy.ts`'s | ~14 |
| 404 and errors | `app/os/not-found-screen.tsx`, `app/root.tsx`, the routes' meta | ~5 |
| Meta | `app/core/pages.ts` (titles and descriptions of the home, contact and mentions pages) | ~6 |
| Project data | `app/core/projects.ts`: 19 descriptions, 11 screenshot alts, 7 kinds, 4 folder names | ~41 |
| Studio | `app/core/studio.ts`, `app/content/studio.md`, `contact.txt` | a page |
| READMEs | `app/content/readme/*.md`, 19 files | ~9,100 words |
| Mentions légales | `app/core/legal.ts`, `privacy.ts` | both languages exist |

## One language per page

What a visitor reads is in one language: titles, menus, icon and window names, folder titles, what the shell prints, alt text,
`aria-label`s, meta, preview images. The other language shows in one place, the switch, which names each language in its own
words (`Français` on an English page, `English` on a French one, with its `lang`), the way a reader of that language finds it.

What stays the same in both languages is a name, not a word:

- **The addresses**, English on both sides, by the user's choice: `/`, `/projects/<slug>`, `/contact`, `/legal-notice`.
- **The shell's file system**, English on both sides for the same reason: `~/README`, `~/contact.txt`, `~/legal-notice.txt`,
  `~/projects/{web,addons,engines,tools}/<slug>/README`, as the shell, `browse`, the pager's title and the phone's README pane show
  them. A folder's title on the desktop is a label (`Moteurs`), its directory a name (`~/projects/engines`).
- **Proper names**: Jellycat Studio, Jelly-OS, Jelly HD (the disk's name), the projects' names and slugs, Gero Lab, the stacks
  (React, Vite…), `jellycat.fr`.
- **The names the shell's system itself types**, as a French Linux keeps them: the commands, their options and arguments (`ls`,
  `cd`, `cat`, `open`, `theme green`, `crt on`), the account and host (`guest@jellycat`, `/home/guest`), `jsh`, `tty1`, the `login:` prompt.
  Everything they print is translated.
- **gero's own compiler messages** in the Lab's output: they come from `gero.wasm`, a pinned release of another repository, and are
  marked `lang="en"`. Translating them means changing gero.

Leftovers fixed by this plan: everything in [Where it stands](#where-it-stands-main-df57a03)'s second bullet, and on the French
side, every English word the site would otherwise carry over: the desktop's names Projects, Readme, Lab, Trash, Control Panel,
Info and Screenshots, the folder titles Engines and Tools, and every label, message and alt text. An e2e test checks it both ways
([7](#7-tests-and-checks)).

## 1. One address, the visitor's language

Every page has one address. Which language it is served in is decided for each request, in this order: the `jc-lang` cookie
(`en` or `fr`, written by the switch), else the browser's first language in `Accept-Language` (`fr`, `fr-FR`, `fr-CA`… is French),
else English. A French browser that prefers English first gets English until the switch is used.

### 1a. Two ways to serve it

- **(A) A French prerender, rewritten to at Vercel's edge.** Every page is prerendered twice: English at its path, as now, and
  French under a folder no address names, `_fr/` (`_fr/projects/hundo/index.html`, `_fr/projects/hundo.data`). `vercel.json`
  rewrites each page's address to the French files when the cookie or the browser says French. The browser's address stays
  `/projects/hundo`; the HTML that arrives is already French, so nothing changes on screen after it loads, and a visitor without
  script gets French too.
- **(B) A switch on the client after hydration.** One prerender, English. A head script reads the cookie and
  `navigator.languages` before first paint; for a French visitor it hides the page until the app has hydrated in English and drawn
  itself again in French. On the desktop that is invisible (the first paint is the dark tube, and the desktop mounts after
  hydration anyway); on the phone the page stays blank until the JavaScript has run, and without script it stays English.

**What both cost, plainly.** Crawlers and link previews send no cookie and an English `Accept-Language` or none, so they get
English: the French text is never indexed by a search engine, and a link shared in a French chat shows the English preview
(unless that service's fetcher happens to send French; not checked per service). hreflang no longer applies: it pairs two
addresses, and there is one. The sitemap lists each address once.

**What (A) costs besides:**

- **Vercel's legacy `routes`, not its `rewrites`.** Vercel's newer `rewrites` run after the file system, so a rewrite never fires
  at an address where a file exists, which is every page here (as a summary of its rewrites page puts it; not read verbatim).
  The project's `vercel.json` uses the older `routes`, whose rules run before the file system and take `has` and `missing`
  conditions: Vercel's published schema (`https://openapi.vercel.sh/vercel.json`, read 30 Nov 2026) gives a route `has` and
  `missing` of type `header`, `cookie` or `query`, the value "a string (regex) or a condition operation object", and `handle` one
  of `error`, `filesystem`, `hit`, `miss`, `resource`, `rewrite`. [S0](#s0-what-the-preview-showed) saw it work.
- **The cache.** Vercel's CDN keys a cached response on "request method, URL, host, deployment URL, and scheme, plus `Accept`,
  `Accept-Encoding`, and headers named in `Vary`. Cookies sent with a request are excluded"
  ([its guide to caching personalised pages](https://vercel.com/kb/guide/cdn-cache-personalized-pages)), and since 30 Sep 2026 it
  no longer stores a response whose `Vary` names `Cookie` ([its changelog](https://vercel.com/changelog/vary-cookie-responses-no-longer-cached)).
  On the preview, a rewritten static file was cached by what it was rewritten to: three rounds alternating English and French on
  one address were all `HIT`, each in the right language, with and without `Vary` (which didn't stop the cache either).
- **A second prerender in `buildEnd`.** React Router prerenders a page by sending its server build two requests, the page's `.data`
  and then its HTML, with `X-React-Router-Prerender` headers and `IS_RR_BUILD_REQUEST=yes` (read in 8.5.1's
  `@react-router/dev/dist/vite.js` and `react-router`'s `server-runtime/server.js`). `buildEnd` sends the same two requests for
  every page again, through `createRequestHandler` (a public export), with `Cookie: jc-lang=fr`, and writes what comes back under
  `_fr/`. A root `loader`, allowed with `ssr: false` since the root matches every prerendered path, reads the cookie and gives the
  locale, which the HTML's hydration data then carries. The path is the page's own, so the client hydrates the French HTML on the
  same routes. The headers are React Router's internals, not its API: a test after the build checks the French files exist and
  hydrate (e2e, no console error), and the React Router packages only move on purpose, together.
- **`serve.mjs` applies the rules**, so e2e and Lighthouse see French: it reads `vercel.json` itself and runs its routes through
  `scripts/vercel-routes.mjs`, which `scripts/vercel-routes.test.ts` puts the rules through too, so there is no copy to keep in step.

**Settled: (A), the rewrite** (S0, 30 Nov 2026). It is the one way a French visitor never sees English, on the phone included and
without script, and it is what the user asked for.

### S0: what the preview showed

A throwaway branch, `spike/i18n-rewrite` (8ad77cf, deleted after), deployed once as a preview with the rules below and three
stand-ins (`_fr/index.html`, `_fr/contact/index.html`, `_fr/404.html`: `contact` rather than the planned `legal-notice`, so both
tested addresses had an English file to compare with), read with `curl` on 30 Nov 2026:

- **The rewrite works before the file system**, on `/` and `/contact`: no cookie and no `Accept-Language`, English;
  `fr-FR,fr;q=0.9,en;q=0.8` and a bare `fr`, French; `en-US,en;q=0.9,fr;q=0.8` and `fy-NL`, English; cookie `fr`, French, even with an
  English header; cookie `en`, English, even with a French header. `Content-Language` came back `fr` alone on the French `/contact`
  (the rewrite's header replaced the `en` an earlier rule set).
- **The cache keeps the languages apart**: every alternating request was a `HIT` in the right language, with and without `Vary`.
  `Vary: Cookie, Accept-Language` stays (it costs nothing here and keeps browsers' caches honest).
- **The 404 in the visitor's language** works in the `error` phase: `/nope` and `/projects/no-such` gave the French stand-in with
  the cookie or a French header, the English `404.html` without, and the English one with cookie `en` and a French header.
  `/api/…` kept Vercel's own plain-text 404. (The probe after `{ "handle": "filesystem" }` gave the same answers, but the `error`
  rule covers its addresses too, so it shows nothing of its own; the `error` phase is the one used.)
- **`/mentions-legales`** answered 308 to `/legal-notice`; the security headers (`X-Frame-Options` and the rest) were on every
  answer, the French 404 included.
- **`/_fr/…` is refused**, with a `dest` to a missing file so the `error` phase answers, **but `/%5Ffr/index.html` got through**:
  the rule matched the address as sent and the file system decoded it. The rule matches the encoded forms too
  (`_`, `%5F`, `%5f`, and `f`, `r` encoded), and a test sends them. `//_fr/index.html` was redirected to `/_fr/index.html` and refused.
- **A rewrite to a file that doesn't exist** (`/projects/hundo.data` with the cookie, before any French `.data` existed) served the
  English file, a `HIT`, not a 404. The real build writes every `_fr/…/*.data`, so this can't happen there, and the client never
  takes the locale from a `.data` (the root doesn't revalidate; the store keeps the locale after hydration). Wave 1's first preview
  checks a French `.data` comes back French.

### Wave 1's preview: what it showed

Wave 1's build on the preview (1312e5d), read with `curl` through the protection bypass on 30 Nov 2026:

- `/`, `/projects/hundo`, `/contact`, `/legal-notice`: no cookie and no `Accept-Language`, English; `fr-FR,fr;q=0.9,en;q=0.8`,
  French; cookie `fr`, French; cookie `en` with a French header, English. `Content-Language` and `Vary: Cookie, Accept-Language` on each.
- The cache: alternating English and French on `/projects/hundo`, every answer a `HIT` in the right language.
- `.data`: `/projects/hundo.data` with the cookie came back with the French root data (`locale: fr`), and `/_.data` with a French
  header too: the rewrite to an existing French `.data` works (S0 could only try a missing one).
- `/mentions-legales`: 308 to `/legal-notice`.
- `/_fr/index.html`, `/%5Ffr/index.html`, `/_f%72/index.html`: 404. `/x/../_fr/index.html` sent as is: 404 (Vercel resolves the dot
  segments before its routes match, so the refusal catches it). `/x/%2e%2e/_fr/index.html` sent as is: 403 from Vercel itself. No
  address reaches a French file but a page's own.
- `/nope`: the English 404 without a cookie, the French 404 with the cookie or a French header. `/api/nope`: Vercel's own 404.
- `/og/fr/projects/hundo.png`: 200.

### 1b. The rules, in `vercel.json`'s `routes`

Before the file system, in this order (`serve.mjs` applies the same file, through `scripts/vercel-routes.mjs`):

1. A request for `/_fr/…` itself, in any of its encoded forms, gets a 404 (a `dest` to a missing file, so the `error` phase
   answers): the French files are reached through their English address only.
2. `/mentions-legales` gets a 308 to `/legal-notice`.
3. Cookie `jc-lang=fr`: each page's address and its `.data` (`/`, `/_.data`, `/projects/<slug>`, `/projects/<slug>.data`,
   `/contact`, `/legal-notice` and theirs) is rewritten to the same path under `/_fr/`.
4. No `jc-lang` cookie and `Accept-Language` starting with `fr`: the same rewrite.
5. The pages and their `.data` carry `Vary: Cookie, Accept-Language` and `Content-Language` (`en` or `fr`).

The `Accept-Language` condition is `^\s*fr(?:[-;,].*)?$`: Vercel may anchor a `has` value as `^…$`, so the pattern matches the
whole header either way. In the `error` phase, after the existing `hit` rules: the French 404 (`/_fr/404.html`, status 404) under
the same two conditions, every address but `/api/…`; otherwise Vercel serves `404.html` as now.

### 1c. Remembering the choice

The `jc-lang` cookie (`Path=/`, a year, `SameSite=Lax`, `Secure`), written by the switch and never by the site on its own: until a
visitor chooses, the browser's language decides, on every request. The CNIL exempts it from consent: its guidelines of 17 Sep 2020
list trackers that personalise the interface "pour le choix de la langue" among those that need none, when the personalisation is
an expected part of the service ([the CNIL's summary](https://cnil.fr/fr/cookies-traceurs-que-dit-la-loi)). The CNIL has since
published amended guidelines and a consolidated recommendation, so wave 1 rereads the version in force before the line ships.
The settings stay in localStorage as they are.

### 1d. The head, the sitemap, the previews, the 404

- **`<html lang>`** from the locale, in `root.tsx`'s `Layout` (it reads the root loader's data, so the prerendered file and the
  client agree), and `og:locale` (`en_US` or `fr_FR`).
- **The canonical** is the page's one address, in both files. No hreflang (one address). The sitemap is unchanged: each address
  once.
- **The preview images**: one per page and language, the French under `/og/fr/` (`/og/fr/projects/hundo.png`), named by the
  French file's `og:image`, so a fetcher that sends French gets a French preview with nothing English on it. Most fetchers get
  the English. French runs longer, so more descriptions reach the third line's `...` and more titles shrink: wave 3 looks at
  every image.
- **The 404**, in the visitor's language, by the same rules: the not-found route is prerendered in French too, moved to
  `_fr/404.html` as the English one is to `404.html`, and served by the `error` phase's rule ([1b](#1b-the-rules-in-verceljsons-routes)),
  which S0 saw work.

## 2. The library: our own typed dictionaries

The user's pick. The shape:

- `app/i18n/locale.ts`: `LOCALES = ["en", "fr"]`, `cookieLocale` and `requestLocale` (the root loader reads the cookie of the
  request, which only the build's French pass sends: the browser's language is the edge's business alone), a small store holding the
  switch's choice, `LocaleContext` and `useLocale()` (the root provides the choice, else the language the page was served in),
  `currentLocale()` for a client loader, and `setLocale()`, which writes the cookie.
- Each surface keeps its words beside its code, in a `text.ts` of its own (`app/os/desktop/text.ts`, `app/os/shell/text.ts`…):
  `const en = {…}` and `const fr: Text<typeof en> = {…}`, where `Text<T>` has the same keys and the same function signatures, so
  the compiler refuses a missing or extra key and a wrong argument. A message with values is a function; each language writes its
  own plurals (French counts 0 and 1 as singular). A component calls `useText(desktopText)`; code outside React (the shell's
  commands, the file system, the boot facts, `og.ts`, `pages.ts`) takes the locale as an argument. A surface's chunk carries both
  of its languages, so its strings once more (wave 1 records the build's chunk sizes before and after). The phone's `text.ts`
  already exists (its plural helpers) and grows.
- Words several surfaces share (folder names, project kinds, Stack / Link / Source / Screenshots, "N pictures", the Control
  Panel's name, the mentions' title, the two languages' names) go in `app/i18n/common.ts`, written once in wave 1, so the
  surfaces' waves never edit one file together.
- Content with its own shape stays in its files: a project's prose fields become `{ en, fr }` in `projects.ts`; a README in French
  is `app/content/readme/fr/<slug>.md`; the studio's Readme `app/content/studio.fr.md`; the mentions get one notice per locale
  from the facts `legal.ts` already has. The README loader and the project route's `clientLoader` take the locale.

## 3. What is translated

Everything a reader reads ([One language per page](#one-language-per-page) has what stays and why). By surface:

| | Translated | Stays (names) |
| --- | --- | --- |
| Desktop | menus, every icon's and window's name (Projets, Lisez-moi, Labo, Corbeille…), folder titles, Info's labels, buttons and their names, alerts, the Control Panel, the viewer, the Lab's controls and states | Jelly-OS, Jelly HD, Terminal and Contact (the same word in French), gero's compiler messages |
| Shell | `help`, the welcome, `Try:`, the login's "Last login", every message (GNU's French style: `jsh: foo : commande introuvable`), the `open` card's labels, the pager's and `browse`'s key labels and titles, `date`'s output, and `theme`'s and `crt`'s confirmations | the file system's names in both languages (`~/README`, `~/contact.txt`, `~/legal-notice.txt`, `~/projects/{web,addons,engines,tools}/<slug>/README`), the commands, options and arguments (`theme green`), `guest@jellycat`, `/home/guest`, `jsh`, `tty1`, `login:`, `[jellycat] 0:jsh*` |
| Phone | every heading, card, label, button, dialog, the sheet, the footer, every `aria-label` | |
| Boot | the labels (`Mémoire`, `Processeurs`, `Écran`, `Horloge`, `Projets`, `Labo`), the values' words (`au moins 8 Go`, `moteurs 1`), `Démarrage`, the boot screen's hidden text | the banner `Jelly-OS 1.0 tty1`, `Jelly HD`, `gero 0.5.5` |
| Contact | labels, states, field errors, the notice's name | |
| Meta | every title and description, the preview images | `Jellycat Studio`, `og:site_name` |
| Data | each project's description, kind and screenshot alts, the folder names | names, stacks, links, sources, slugs |
| Studio | the Readme and `contact.txt` | |
| READMEs | all 19, below | |
| Mentions | one notice per language ([5](#5-the-mentions-page)) | |
| Manifest | | `site.webmanifest`: one file, names only |

"Addons" stays in French: it is the word French players use for them, and "extension" means an expansion of the game in French
WoW. The glossary read confirms it with the rest.

**The 19 project READMEs** are translated here, `app/content/readme/fr/<slug>.md`, about 9,100 words. Each French file must parse
into the same blocks as its English (same kinds in the same order, same links and code spans). Beside it, `fr/<slug>.sha256` holds
the hash of the English it was translated from (the Markdown subset has no comments), so a README updated from its repository
fails a test until its French is looked at again. A link to another project stays `/projects/<slug>` in both.

**Who writes the French:** drafted here, on Opus, following the project's rules (the facts translated, nothing added; no
taglines). The visitor is `vous`, as the privacy notice already says. French typography: a no-break space before `:` `;` `!` `?`
and inside `« »`; straight apostrophes, as `legal.ts` has them. A glossary in wave 1 fixes the recurring terms once, with a pick
for each: Projets, Lisez-moi, Labo, Corbeille, Panneau de configuration, Infos, Captures d'écran,
the kinds (Application web, Addon WoW…), the menus (Fichier, Édition, Affichage, Spécial, Fenêtre). It goes to the user with the
first read. **The user reads all of it**, on the preview, before `main` moves: wave 5 builds one page with every string and
README side by side for that read. The privacy notice and the mentions are the user's to approve, as before.

## 4. The switch

One action everywhere: `setLocale()` writes the cookie and the app draws itself again in the other language, on the same address,
with no reload: every word comes from the dictionaries, which are in the client already, and the one piece of content from a
loader, a project's README, comes from its chunk through the route's `clientLoader`, which runs again. The windows stay where they
are; window titles are derived when drawn, so the open ones follow. A later load of any page gets the new language from the edge,
through the cookie. If drawing again proves fragile somewhere (a store holding words, a chunk), the fallback is the same cookie and
`location.reload()`, which keeps the address (a reload doesn't replay the boot).

- **Desktop:** a menu at the menu bar's right, before the clock, titled `EN` or `FR`, with the two languages as radio items
  (`menus.tsx` already draws radio items with a `lang` of their own), and a Language row in the Control Panel.
- **Phone:** a button in the header naming the other language (`Français` on an English page), and the same Language row in the
  sheet (`settings-controls.tsx` serves both layouts). Without script there is no switch (it writes a cookie): the browser's
  language decides, through the edge.
- **Shell:** `lang` prints the language, `lang fr` and `lang en` change it (with completion and a `help` line). The log is drawn
  again in the new language (the welcome, the directory and the history kept: a log holds lines already printed), and a `lang` that
  changes the language ends its line. The prompt and the paths don't change.

## 5. The mentions page

One address, `/legal-notice`, its notice in the visitor's language: titled `Mentions légales` in French and `Legal notice` in
English, each with only its own text. `legal.ts` keeps its facts and its two builders, and gives the notice for a locale. Every
place that names the page names it in the page's language: the cat menu's item, Jelly HD's item, the window's title, the phone's
footer link, the `h1`, the document's title, the meta description (an English one is written: "Legal notice for jellycat.fr: the
publisher, the host and personal data."), the preview image. The shell's file is `~/legal-notice.txt` in both languages
(a name, as the address is), its text in the session's language. The `lang="fr"` marks go. `/mentions-legales` gets a 308 to `/legal-notice`, so the address
already on main keeps working.

**The storage line**, the last line of the personal data section, gains the cookie. Today:

> Ce site garde dans votre navigateur les réglages que vous choisissez : phosphore, effets, motif du bureau et son. Ils ne
> quittent pas votre appareil.
>
> This site keeps the settings you choose in your browser: phosphor, effects, desktop pattern and sound. They don't leave your
> device.

Approved by the user, 30 Nov 2026 ("Approve as written (Recommended)"), shipping with wave 1 beside the cookie (a no-break space
before `:` and `;` in the French):

> Ce site garde dans votre navigateur les réglages que vous choisissez : phosphore, effets, motif du bureau et son. Ils ne
> quittent pas votre appareil. La langue que vous choisissez est gardée un an dans un cookie, jc-lang ; votre navigateur
> l'envoie avec chaque requête pour que le site vous réponde dans cette langue. Sans ce cookie, le site suit la langue de votre
> navigateur.
>
> This site keeps the settings you choose in your browser: phosphor, effects, desktop pattern and sound. They don't leave your
> device. The language you choose is kept for a year in a cookie, jc-lang; your browser sends it with each request so the site
> answers in that language. Without it, the site follows your browser's language.

It says what is kept, where, for how long and why, and that this one leaves the device (it goes to the host with each request,
which the settings never do). No line on the English notice says the French is authoritative: the law asks for none.

Since 1 Dec 2026 the settings also hold where the visitor put the desktop's icons, and the first sentence names them, as the user
approved that day ("Approve as written (Recommended)"); the cookie's sentences are unchanged:

> Ce site garde dans votre navigateur les réglages que vous choisissez : phosphore, effets, motif du bureau, son et emplacement des
> icônes du bureau. Ils ne quittent pas votre appareil.
>
> This site keeps the settings you choose in your browser: phosphor, effects, desktop pattern, sound and where you put the desktop's
> icons. They don't leave your device.

## 6. Formats

- **Clocks:** `HH:MM`, 24-hour, as now in both languages.
- **`date`, "Last login", the boot's `Clock`:** English as now (`Mon Nov 30 2026 00:34:55`); French as GNU `date` prints it under
  `fr_FR` (`lun. 30 nov. 2026 00:34:55`), from `Intl.DateTimeFormat`, the output fixed in a test so a browser's change shows.
- **Numbers:** `Intl.NumberFormat(locale)`, with U+202F swapped for U+00A0 (VT323 lacks it); `5,000` and `5 000`. Units in French:
  `Go`, `Ko`.
- **Sorting:** a folder window's labels by name in the page's language (`compareNames`, `folder-model.ts`); the shell's names in one
  order (`sortedChildren`, `fs.ts`), since they are the same names in both languages.
- One `app/i18n/format.ts` holds all of it, and a unit test checks every string both dictionaries can produce uses only
  characters VT323 draws.

## 7. Tests and checks

- **Unit:** the compiler holds the keys and the argument types. Tests add: no empty string; a French function taking as many
  arguments as its English (the compiler lets it take fewer); a French string equal to its English only where listed (`Contact`,
  `Terminal`…), so a pasted English line fails; every character in VT323; `vercel.json`'s routes on cookies and `Accept-Language`
  values (`fr-FR,fr;q=0.9,en;q=0.8` French, `en-US,en;q=0.9,fr;q=0.8` English, none English, a cookie over the header), the
  refusal of `/_fr/` in its encoded forms, the redirect and the French 404, through the code `serve.mjs` uses; README parity and
  source hashes (wave 4).
- **After the build:** `assertFrench` stops the build unless every page has its `_fr/` HTML and `.data`, the French HTML is
  `<html lang="fr">` and its English twin `lang="en"`, and both name the same route modules. The French files' policies are
  checked by `e2e/csp.spec.ts`, which loads each at its English address with the French cookie; `writeImages` stops on any image it
  can't draw.
- **Stories:** a `stories:fr` project, every story once more in French on the green phosphor, axe included (the locale through a
  toolbar global, as the phosphor's).
- **e2e** (on `serve.mjs`, which applies the rules): `axe.spec.ts` and `aria.spec.ts` once more with `jc-lang=fr`, and the keyboard
  walk on the French desktop (longer labels). A new `i18n.spec.ts`: Playwright's `locale: "fr-FR"` (it sends `Accept-Language`)
  gets French with no cookie, and English once `jc-lang=en` is set; the French page hydrates with no console error and no English
  painted first; the switch on the desktop (menu and Control Panel, a window open across it, its title following), on the phone
  (the header's button, the sheet) and in the shell (`lang fr`); the cookie written;
  `/mentions-legales` redirected; `/_fr/` refused; the 404 in each language; and **no mixing**: on every page, in the desktop's
  open windows, the shell's `tree` and the phone's pages, no string of the other language's dictionaries that differs from its
  own, and no `lang` attribute but the switch's. The other specs stay English.
- **Lighthouse:** a French run of both presets on `/`, `/projects/hundo` and `/contact`, held to the same scores, on a copy of the
  build with the French files at the English paths (`scripts/french-dist.mjs`), read by Lighthouse's own static server as the
  English runs are: `serve.mjs` doesn't compress, and a first try on it scored `/projects/hundo` 0.81 for 728 KiB against 356.
- **Looks:** every window, page and dialog screenshotted in French at 1:1 in real Chrome and compared with the English, zoomed in,
  for the fixed sizes French could break (the Contact window's 96px labels, menus, buttons, the boot log's 12-character labels,
  the preview images' titles). A difference becomes a rule in `docs/design.md` in the same commit.
- **On each preview, by hand:** `curl -sI` on `/` and `/projects/hundo` with no cookie, with `Accept-Language: fr`, with each
  cookie, on `/mentions-legales`, on `/_fr/` and its encoded forms, on `/x/%2e%2e/_fr/index.html` with `--path-as-is` (whether
  Vercel resolves dot segments before its routes match; `serve.mjs` matches the address as sent), and on a French `.data`, reading
  `content-language` and `x-vercel-cache`.

## 8. Waves

The site changes language once: the waves land on a release branch, `i18n`, as Phase 2 did on `phase-2`
([its release branch](phase-2.md#the-release-branch)): each child cuts its worktree from `origin/i18n`, each push is to `i18n`
on the user's go (a preview deploy, CI through a draft pull request into `main`), and `main` gets all of it in one fast-forward
after the user's read. The live site never shows half a French site.

| Wave | What | Files | Runs beside | Size |
| --- | --- | --- | --- | --- |
| **0** (the opener) | this plan on `i18n`, which the opener cuts from `main`; the draft pull request into `main` after that first push | `docs/i18n-plan.md` | | docs |
| **S0** spike, done | the rules in `vercel.json` and three stand-ins on a throwaway branch, one preview, `curl`, the branch deleted; (A) settled ([what it showed](#s0-what-the-preview-showed)) | | | done |
| **1** infrastructure | `app/i18n/` (`localeFor`, the store, `useLocale`, `setLocale`, `useText`, `Text<T>`, `format.ts`, `common.ts` with its French); the root loader and `<html lang>`; `pageMeta`'s `og:locale`; the French prerender in `buildEnd` and the French preview images; the French 404; `vercel.json`'s rules, which `serve.mjs` applies through `scripts/vercel-routes.mjs`; the switch in the menu bar, the Control Panel, the sheet, the phone's header and the shell; content shapes with an English fallback (`{ en, fr? }` in `projects.ts`, the README and studio loaders by locale, `legal.ts` by locale); `/legal-notice` and its redirect; the storage line as approved ([5](#5-the-mentions-page)); the glossary; the tests' frame (unit, after-build, `stories:fr`, `i18n.spec.ts`, the French Lighthouse runs) | ~40 files, most of them small edits | nothing: it lays the ground | large |
| **2a** desktop | the desktop's words into `app/os/desktop/text.ts` and its French; window titles derived when drawn; the viewer, the Lab, the controls | `app/os/desktop/**` but `apps/terminal.tsx`, `app/os/viewer/**`, `app/os/lab/**`, `app/os/controls/**`, `app/lab/use-gero.ts`, `run.ts` | 2b, 2c, 3a, 3b, 4a, 4b | ~110 strings, ~25 files |
| **2b** shell and boot | `help`, messages, welcome, login, pager, `browse`, `open`'s card, `date`; the boot's facts and screen | `app/core/shell.ts`, `fs.ts`, `complete.ts`, `app/os/shell/**`, `app/os/boot/**`, `app/os/boot-screen.tsx`, `app/os/desktop/apps/terminal.tsx` | 2a, 2c, 3a, 3b, 4a, 4b | ~80 strings, ~15 files |
| **2c** phone and contact | the phone's words, the contact form's | `app/os/phone/**`, `app/os/contact/**` | 2a, 2b, 3a, 3b, 4a, 4b | ~45 strings, ~15 files |
| **3a** project data | the 19 descriptions and 11 alts in French (the kinds are wave 1's, in `app/i18n/common.ts`); every preview image looked at | `app/core/projects.ts`, `app/core/pages.ts` | 2a–2c, 3b, 4a, 4b | ~45 fields, 2 files |
| **3b** studio and mentions | the studio's Readme and `contact.txt` in French; the mentions as one notice per language | `app/core/studio.ts`, `app/content/studio.fr.md`, `app/core/legal.ts`, `privacy.ts`, `app/os/legal/**` | 2a–2c, 3a, 4a, 4b | a page and the notices, ~8 files |
| **4a** READMEs: web, engines, tools | 8 READMEs in French | `app/content/readme/fr/`: hundo, farseer, lucarne, wow-locker, gero, addon-kit, wow-data, harness | everything after 1 | ~3,900 words |
| **4b** READMEs: addons | 11 READMEs in French | `app/content/readme/fr/`: the 11 addons | everything after 1 | ~5,300 words |
| **5** close | `fr?` becomes `fr`, so the compiler refuses a missing translation; all 19 READMEs required; the no-mixing e2e on every surface; the read page for the user; screenshots in both languages; Lighthouse on both presets and both languages; `docs/design.md` (a Languages section with the one-language rule, and Mentions légales, Shell, Phone, Desktop, Link previews, Words changed), `docs/plan.md` (the decision), the README; the whole branch's review; `main` fast-forwarded on the user's go | docs, a few type lines, one spec | | medium |

Wave 1 builds on `i18n` once S0 is in (it is). After wave 1 the seven children
of waves 2 to 4 touch no file together and can all run at once; each is a commit with its own push go to `i18n`. The French is
prose, so every wave that writes it runs on Opus; wave 1 too, for the design it settles. Wave 4's two halves read the same
glossary but write separate files, and each README's hash sits beside its own file, so the two halves never edit one file.

## Wave 1: what it laid, what it hands on

Wave 1 laid the ground as section 8 says, with three changes to the split: the shell's `~/mentions-legales.txt` became
`~/legal-notice.txt` with the address (not in 2b), the French meta of the home, contact and mentions pages is written (3a keeps the
projects' prose), and `scripts/serve.mjs` reads `vercel.json` and applies its routes through `scripts/vercel-routes.mjs` instead of
keeping a copy of them, so e2e checks the rules that ship. The surfaces read the new shapes in their own waves, so no two waves share a
file:

- **2a, desktop:** `folderName` for the folder titles, `projectIn` for Info's kind and description and the viewer's alts, `studioReadme`
  and `studioRest` in the Readme window, window titles derived when drawn, `commonText.legalTitle` for the cat menu, Jelly HD and the
  window (their `lang="fr"` marks go).
- **2b, shell and boot:** `projectIn` for the `open` card and `browse`'s, `studioReadme` and `studioRest` for `~/README`, `formatDate`
  for `date` and the boot's Clock, `formatLogin` for the last login (`ls` sorts names, the same in both languages, in one order).
- **2c, phone and contact:** `projectIn` and `folderName` for the cards, the project page, the pictures and the viewer, `studioRest` on
  the home page, `commonText.legalTitle` in the footer.
- **3b, mentions:** the page and the window draw the visitor's notice alone, titled in its language.
- **5:** the no-mixing e2e, once every surface speaks French.

## Settled since

- **S0** settled the rewrite, (A) ([what it showed](#s0-what-the-preview-showed)).
- **The storage line** ([5](#5-the-mentions-page)): "Approve as written (Recommended)", the French and the English exactly as
  proposed; it ships with wave 1.
