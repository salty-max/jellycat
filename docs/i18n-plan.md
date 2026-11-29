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
  cookie (the mentions' storage line gains it; its words are in [5](#5-the-mentions-page), for the user's approval), our own
  typed dictionaries, the switch everywhere, the 404 in the visitor's language if the edge can serve it (else one file for both,
  [1d](#1d-the-head-the-sitemap-the-previews-the-404)), the shell's system names kept, and the `i18n` release branch, `main` moved once after the user has read all the French on the preview.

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

- **Vercel must do it, and that is not verified.** Vercel's newer `rewrites` run after the file system, so a rewrite never fires at
  an address where a file exists, which is every page here (as a summary of its rewrites page puts it, the file system takes
  precedence over rewrites; not read verbatim). The project's `vercel.json` uses the older `routes`, whose rules before
  `{ "handle": "filesystem" }` run before the file system, and whose rules take `has` and `missing` conditions on a cookie or a
  header (`type: "cookie" | "header" | "host" | "query"`, the value a regex,
  [Vercel's vercel.json reference](https://vercel.com/docs/project-configuration/vercel-json)). The part about `routes` taking
  `has` comes from a summary of that page, not its verbatim text, and nothing says how a rewritten static file is cached. So a
  spike settles it first ([S0](#8-waves)).
- **The cache.** Vercel's CDN keys a cached response on "request method, URL, host, deployment URL, and scheme, plus `Accept`,
  `Accept-Encoding`, and headers named in `Vary`. Cookies sent with a request are excluded"
  ([its guide to caching personalised pages](https://vercel.com/kb/guide/cdn-cache-personalized-pages)). If the rewrite is decided
  before the cache is looked up, each language is a different file and nothing mixes; if not, one visitor could get the other's
  language. The safe header is `Vary: Cookie, Accept-Language` on the pages and their `.data`, and since 30 Sep 2026 the CDN no
  longer stores a response whose `Vary` names `Cookie` ([Vercel's changelog](https://vercel.com/changelog/vary-cookie-responses-no-longer-cached)):
  the HTML is then fetched from the deployment's storage on each request (the scripts, styles, fonts and pictures under
  `/assets/` keep their year-long cache). The spike reads `x-vercel-cache` to see which it is, and whether `Vary` can go.
- **A second prerender in `buildEnd`.** React Router prerenders a page by sending its server build two requests, the page's `.data`
  and then its HTML, with `X-React-Router-Prerender` headers and `IS_RR_BUILD_REQUEST=yes` (read in 8.5.1's
  `@react-router/dev/dist/vite.js` and `react-router`'s `server-runtime/server.js`). `buildEnd` sends the same two requests for
  every page again, through `createRequestHandler` (a public export), with `Cookie: jc-lang=fr`, and writes what comes back under
  `_fr/`. A root `loader`, allowed with `ssr: false` since the root matches every prerendered path, reads the cookie and gives the
  locale, which the HTML's hydration data then carries. The path is the page's own, so the client hydrates the French HTML on the
  same routes. The headers are React Router's internals, not its API: a test after the build checks the French files exist and
  hydrate (e2e, no console error), and the React Router packages only move on purpose, together.
- **`serve.mjs` learns the rules**, so e2e and Lighthouse see French: the cookie and `Accept-Language` read from the request, the
  same order, the `_fr/` file served. One module holds the rules' patterns; a unit test checks `vercel.json` says the same.

**Recommended: (A), the rewrite**, if the spike shows Vercel takes `has` in `routes` before the file system and caches each
language apart (or serves the HTML uncached under `Vary`). It is the one way a French visitor never sees English, on the phone
included and without script, and it is what the user asked for. If the spike fails, (B), with its blank phone page until
hydration, is the fallback, and it changes waves 1 and 7's mechanics only: the dictionaries, the switch, the content and the
waves stay.

### 1b. The rules, in `vercel.json`'s `routes`

Before the file system, in this order (patterns written once, in the module `serve.mjs` reads too):

1. A request for `/_fr/…` itself gets a 404: the French files are reached through their English address only.
2. `/mentions-legales` gets a 308 to `/legal-notice`.
3. Cookie `jc-lang=fr`: each page's address and its `.data` (`/`, `/_.data`, `/projects/<slug>`, `/projects/<slug>.data`,
   `/contact`, `/legal-notice` and theirs) is rewritten to the same path under `/_fr/`.
4. No `jc-lang` cookie and `Accept-Language` starting with `fr`: the same rewrite.
5. The pages and their `.data` carry `Vary: Cookie, Accept-Language` (or not, by the spike) and `Content-Language` (`en` or `fr`).

After the file system, for an address with no file: the French 404 (`/_fr/404.html`, status 404) under the same two conditions,
else the English `404.html` (rules after `{ "handle": "filesystem" }` run only when no file matched; S0 checks Vercel honours a
`has` there).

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
  `_fr/404.html` as the English one is to `404.html`, and served by the rule after the file system ([1b](#1b-the-rules-in-verceljsons-routes)).
  If S0 shows Vercel won't take a condition there, the fallback is one `404.html` holding both screens, each in its `lang`, the
  English shown and a head script (hashed by the CSP, as the settings' is) showing the French one instead under the same order
  (the cookie, else `navigator.languages`); without script, both. Either way one language is on screen; S0 picks, it isn't the
  user's choice.

## 2. The library: our own typed dictionaries

The user's pick. The shape:

- `app/i18n/locale.ts`: `LOCALES = ["en", "fr"]`, the order in [1](#1-one-address-the-visitors-language) as a pure function
  (`localeFor(cookie, acceptLanguage)`, shared by the root loader, `serve.mjs`'s copy of the rules and the 404's script), a small
  store the client keeps the current locale in (from the root loader's data at hydration, then from the switch), `useLocale()`,
  and `setLocale()`, which writes the cookie.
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
- **Shell:** `lang` prints the language, `lang fr` and `lang en` change it (with completion and a `help` line). What the log
  already holds stays as it was typed; what follows is in the new language. The prompt and the paths don't change.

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

Proposed (for the user's approval; a no-break space before `:` and `;` in the French):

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

## 6. Formats

- **Clocks:** `HH:MM`, 24-hour, as now in both languages.
- **`date`, "Last login", the boot's `Clock`:** English as now (`Mon Nov 30 2026 00:34:55`); French as GNU `date` prints it under
  `fr_FR` (`lun. 30 nov. 2026 00:34:55`), from `Intl.DateTimeFormat`, the output fixed in a test so a browser's change shows.
- **Numbers:** `Intl.NumberFormat(locale)`, with U+202F swapped for U+00A0 (VT323 lacks it); `5,000` and `5 000`. Units in French:
  `Go`, `Ko`.
- **Sorting:** `localeCompare(…, locale)` where names are sorted for display (`fs.ts`, `folder-model.ts`).
- One `app/i18n/format.ts` holds all of it, and a unit test checks every string both dictionaries can produce uses only
  characters VT323 draws.

## 7. Tests and checks

- **Unit:** the compiler holds the keys. Tests add: no empty string; a French string equal to its English only where listed
  (`Contact`, `Terminal`…), so a pasted English line fails; every character in VT323; `localeFor` on cookies and
  `Accept-Language` values (`fr-FR,fr;q=0.9,en;q=0.8` French, `en-US,en;q=0.9,fr;q=0.8` English, none English, a cookie over the
  header); `vercel.json`'s rules equal to the shared module's; README parity and source hashes; the file system's names the
  same in both locales.
- **After the build:** every page has its `_fr/` HTML and `.data`, the French HTML's `<html lang="fr">`, its route ids the
  English one's, its CSP written; `/og/fr/` has an image per page.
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
- **Lighthouse:** a French run of both presets on `/`, `/projects/hundo` and `/contact`, served by `serve.mjs` with
  `Cookie: jc-lang=fr` in Lighthouse's `extraHeaders` (its static server can't apply the rules), held to the same scores.
- **Looks:** every window, page and dialog screenshotted in French at 1:1 in real Chrome and compared with the English, zoomed in,
  for the fixed sizes French could break (the Contact window's 96px labels, menus, buttons, the boot log's 12-character labels,
  the preview images' titles). A difference becomes a rule in `docs/design.md` in the same commit.
- **On each preview, by hand:** `curl -sI` on `/` and `/projects/hundo` with no cookie, with `Accept-Language: fr`, with each
  cookie, on `/mentions-legales`, on `/_fr/`, reading `content-language` and `x-vercel-cache`.

## 8. Waves

The site changes language once: the waves land on a release branch, `i18n`, as Phase 2 did on `phase-2`
([its release branch](phase-2.md#the-release-branch)): each child cuts its worktree from `origin/i18n`, each push is to `i18n`
on the user's go (a preview deploy, CI through a draft pull request into `main`), and `main` gets all of it in one fast-forward
after the user's read. The live site never shows half a French site.

| Wave | What | Files | Runs beside | Size |
| --- | --- | --- | --- | --- |
| **0** (the opener) | this plan on `i18n`, which the opener cuts from `main`; the draft pull request into `main` after that first push | `docs/i18n-plan.md` | | docs |
| **S0** spike | the rules of [1b](#1b-the-rules-in-verceljsons-routes) in `vercel.json` and three static stand-ins (`public/_fr/index.html`, `public/_fr/legal-notice/index.html`, `public/_fr/404.html`), pushed to a throwaway branch for a preview deploy on the user's go, read with `curl` (each cookie, `Accept-Language`, a missing address, `x-vercel-cache` on repeated requests, `Vary` with and without), then the branch deleted; the findings into this file, and (A) or (B) settled | `vercel.json`, two stand-ins, this file | wave 0 | small, one push |
| **1** infrastructure | `app/i18n/` (`localeFor`, the store, `useLocale`, `setLocale`, `useText`, `Text<T>`, `format.ts`, `common.ts` with its French); the root loader and `<html lang>`; `pageMeta`'s `og:locale`; the French prerender in `buildEnd` and the French preview images; the 404's two screens and script; `vercel.json`'s rules and `serve.mjs`'s copy, from one module; the switch in the menu bar, the Control Panel, the sheet, the phone's header and the shell; content shapes with an English fallback (`{ en, fr? }` in `projects.ts`, the README and studio loaders by locale, `legal.ts` by locale); `/legal-notice` and its redirect; the glossary; the tests' frame (unit, after-build, `stories:fr`, `i18n.spec.ts`, the French Lighthouse runs) | ~40 files, most of them small edits | nothing: it lays the ground | large |
| **2a** desktop | the desktop's words into `app/os/desktop/text.ts` and its French; window titles derived when drawn; the viewer, the Lab, the controls | `app/os/desktop/**` but `apps/terminal.tsx`, `app/os/viewer/**`, `app/os/lab/**`, `app/os/controls/**`, `app/lab/use-gero.ts`, `run.ts` | 2b, 2c, 3a, 3b, 4a, 4b | ~110 strings, ~25 files |
| **2b** shell and boot | `help`, messages, welcome, login, pager, `browse`, `open`'s card, `date`; `~/mentions-legales.txt` renamed `~/legal-notice.txt`; the boot's facts and screen | `app/core/shell.ts`, `fs.ts`, `complete.ts`, `app/os/shell/**`, `app/os/boot/**`, `app/os/boot-screen.tsx`, `app/os/desktop/apps/terminal.tsx` | 2a, 2c, 3a, 3b, 4a, 4b | ~80 strings, ~15 files |
| **2c** phone and contact | the phone's words, the contact form's | `app/os/phone/**`, `app/os/contact/**` | 2a, 2b, 3a, 3b, 4a, 4b | ~45 strings, ~15 files |
| **3a** project data | the 19 descriptions, 11 alts, 7 kinds in French; the home's, contact's and mentions' meta; every preview image looked at | `app/core/projects.ts`, `app/core/pages.ts` | 2a–2c, 3b, 4a, 4b | ~45 fields, 2 files |
| **3b** studio and mentions | the studio's Readme and `contact.txt` in French; the mentions as one notice per language; the storage line as the user approves it | `app/core/studio.ts`, `app/content/studio.fr.md`, `app/core/legal.ts`, `privacy.ts`, `app/os/legal/**` | 2a–2c, 3a, 4a, 4b | a page and the notices, ~8 files |
| **4a** READMEs: web, engines, tools | 8 READMEs in French | `app/content/readme/fr/`: hundo, farseer, lucarne, wow-locker, gero, addon-kit, wow-data, harness | everything after 1 | ~3,900 words |
| **4b** READMEs: addons | 11 READMEs in French | `app/content/readme/fr/`: the 11 addons | everything after 1 | ~5,300 words |
| **5** close | `fr?` becomes `fr`, so the compiler refuses a missing translation; all 19 READMEs required; the no-mixing e2e on every surface; the read page for the user; screenshots in both languages; Lighthouse on both presets and both languages; `docs/design.md` (a Languages section with the one-language rule, and Mentions légales, Shell, Phone, Desktop, Link previews, Words changed), `docs/plan.md` (the decision), the README; the whole branch's review; `main` fast-forwarded on the user's go | docs, a few type lines, one spec | | medium |

Wave 1 waits for S0's verdict and for the dispatcher's word that the softened Readme is on `main`. After wave 1 the seven children
of waves 2 to 4 touch no file together and can all run at once; each is a commit with its own push go to `i18n`. The French is
prose, so every wave that writes it runs on Opus; wave 1 too, for the design it settles. Wave 4's two halves read the same
glossary but write separate files, and each README's hash sits beside its own file, so the two halves never edit one file.

## Still open

- **S0's go**: a push of a throwaway branch for one preview deploy, to see Vercel apply the rules (the rewrites and the French
  404) before the rewrite-or-client pick is final. (A) is recommended; S0 can only take it back.
- **The storage line's words** ([5](#5-the-mentions-page)), for the user's approval.
