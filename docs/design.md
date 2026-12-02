# Jelly-OS design rules

What the mockups (`mockups/phosphor-desktop.html`, `mockups/phosphor-shell.html`, `mockups/phosphor-phone.html`, and for Phase 2's
Lab, contact form, Sound row and link previews `mockups/phase-2.html`) settled, and for the desktop's look the approved old-school
mockup (`old-school-desktop-v1.png`, a composition reference, not coordinates: see Desktop). A component that breaks one of these rules
changes this file in the same pull request.

## Screen

- One phosphor at a time: a screen colour (`--phosphor-fg`), its dim tone for secondary text (`--phosphor-dim`), and the tube's
  black (`--phosphor-bg`). Green, amber and white are defined in `app/app.css`; each dim tone keeps 4.5:1 against its black.
- No other colours in the OS. Emphasis is the full colour against the dim one, or inverse video (dark text on a phosphor block).
  Bold doesn't exist as a weight (VT323 has one): the desktop double-strikes its largest text instead (see Type).
- The desktop's paper (`--paper`, `--ink`, `--ink-dim` in `app/app.css`): its windows, menus and menu bar are the phosphor itself with
  the tube's black for text and lines, as a 1-bit screen draws black on white. `--ink-dim` is the dim tone's counterpart on paper (the
  black with 30% of the phosphor in it), for secondary text; it keeps at least 5:1 against the paper in each phosphor. Only the desktop
  uses them.
- Screenshots of the projects are the one exception: they are shown in their own colours.
- The CRT layer (scanlines, vignette, a soft glow on text) sits over everything, takes no clicks and is hidden from screen readers.
  Flicker is off by default and never runs under `prefers-reduced-motion`. The Control Panel turns each effect off.
- Each effect is a data attribute on `<html>` (`data-phosphor`, `data-scanlines`, `data-glow`, `data-flicker`, `data-dither`), saved
  in the settings store (`app/core/settings.ts`, persisted under `jelly-os:settings`, version 2 since the icons' places joined the
  settings; a version 1 state is read as it is, every choice in it kept). A script in `<head>` sets them from the saved
  values before first paint, so a saved amber screen never flashes green; the store reads them again in an effect after hydration.
  A missing attribute is the default: full tube, flicker off.
- The glow is `0 0 2px` in the dim tone, on text on the tube's black only (paper has none), but for the boot's log, where it widens to `0 0 8px` in the phosphor as the raster opens and settles
  back over 700 ms (see Boot). The desktop mockup used that and the shell mockup `0 0 3px` in the text's own colour;
  one value now serves both, the softer one, which keeps 18px and 20px text crisp. Inverse video (`inverse`) takes the glow off.
- The dither is the desktop's coarse 1-bit stipple: one pixel of the dim tone in every eight over the tube's black, on a diagonal 4px
  grid (`dither` utility); it can be turned off.
- Over the desktop the CRT layer is lighter than over the boot and the phone: scanlines at 7% (28% elsewhere), a faint grain on the
  paper rather than stripes across it, and a vignette that starts at 78% out and reaches 20% black (60% from 60% elsewhere), so the
  paper stays sharp to the corners. It follows
  `[data-layout="desktop"]`, so the boot screen keeps the full tube.
- The screen's corners are square everywhere: on a computer the tube (`Crt`) fills the window to its corners (the mockups' 22px rounded
  frames were dropped at the user's word), the boot and the shut-down screen with it. On a phone the page is the screen, its background the tube's black (also where iOS overscrolls and under a short page), and
  its CRT layer is fixed over the viewport (see Phone). The text is never warped: curvature would take it out of the DOM.
- The layout is chosen by screen size: the desktop from 768px wide and 520px tall, the phone's page under that. Both are
  prerendered and the page's CSS shows one before any script; a screen without JavaScript gets the phone's page. While a text field
  has the focus (the Terminal's input) the layout holds, and a change waits for the blur and a second more, so a tablet whose
  browser shrinks the page for its keyboard never swaps the desktop out mid-line.

## Type

- VT323, self-hosted (`@fontsource/vt323`), with ligatures off.
- VT323 has no box-drawing characters: trees and frames are drawn in ASCII (`|--`, `` `-- ``) or with CSS borders.
- Desktop text 28px on 32px lines (window titles, labels, info lines, menus, fields, buttons, the Control Panel, lists, the Lab, and the
  Terminal's shell): of 26px to 30px, 28px renders VT323 cleanest in Chrome at 1:1 (the fewest grey edge pixels, 2.6px stems against
  2.3px at 24px).
- Double-struck only where VT323's pixel is 2px or more: the glyph is drawn twice, the second 1px to the right (`text-shadow: 1px 0 0
  currentColor`), as 1-bit screens drew bold, and a pixel of 2px leaves a counter at least 1px open under the second strike. Below that
  the counters are 1 to 2px and the strike fills them. Measured from 20px to 64px (the narrowest open run across the middle of the glyph,
  in Chrome at 1:1): struck across, the m stays open from 40px, the w from 36px and the M from 48px; struck 1px down instead, the w
  closes at 24px. So on the desktop only the studio Readme's 64px name is double-struck (its m's counters 2px single, 1px struck). Every
  other text, 20px to 52px, is single-struck: the compact 52px name too, whose pixel is about 1.6px and whose struck counters are
  hairlines, so the name's weight changes with the Readme's type. The text is lighter than the approved mockup's lettering, with every
  counter open. On the tube's black the glow stays beside the text; paper has none. VT323 is condensed (0.4em a character), so the text
  is nearly as tall as the mockup's but narrower.

## Icons

- The cat is the approved filled brand mark, with stepped-circle pupils and one square reflection per eye. Its canonical paths
  live in `branding/source/mark.json`, rendered by `app/brand/mark.tsx`; it replaces the mockups' placeholder cat. It occupies
  the existing 16px and 32px icon slots, and the 64px boot slot, with its proportions preserved. Its foreground follows the
  selected phosphor, its counters are opaque tube black, and both swap for inverse video. No new features or smoothing.
- Other icons are 1-bit pixel art in two sizes, each in our own drawing. The small ones, on a 16×16 grid (the mockups'), are shown at 2×
  (32px) in a folder's list and on the phone. The large ones are the desktop's: the same things redrawn 24 cells across and as tall as
  each one is (14 to 17 rows), at 3× (72px across, 3px lines) on the desktop and in an Info window and at 4× (96px, 4px lines) in a
  folder's icon view, the approved mockup's size and weight. On a screen under 730px tall a folder's step down to 3×: CSS sets the width
  and the height follows the view box, so a cell stays whole pixels. The desktop's stay at 3× at every size, their grid taking another
  column rather than smaller icons (see Desktop). Each is centred across its 24 cells, so it sits on whole pixels in its cell; in a folder the columns share out the window's width, so an icon's x can fall between
  pixels, and Chrome draws it snapped to them (measured at 1:1). In a folder's icon view every icon stands on the foot of a box as tall
  as that folder's tallest, so the labels line up across a row; in an Info window the icon's box is 16 rows (48px), centred on whole pixels
  beside the two 32px lines. The folder's, the disk's and the monitor's corners are cut by a cell, as the mockup rounds them. The
  title-bar glyphs (close, collapse, zoom, previous, next) are 8×8, shown at 2× in a window's boxes and 1× elsewhere.
- Two tones: the outline in the phosphor colour (`currentColor`), the inside in the tube's black (so the dithered desktop doesn't show
  through).
- A selected icon is drawn inverted (outline in the black, inside in the phosphor), and its label turns to inverse video.
- On paper (a folder window, the Info window, an alert, the menu bar) an icon is drawn the other way round: ink outline, paper inside
  (`inverted`, in the phosphor's colour), and back to phosphor on ink when selected. The cat on the menu bar is the approved mark drawn
  the same way (ink with paper counters), and turns with the bar's titles when its menu is open; it is never redrawn.
- They are SVG components (`app/os/icons/`), one square path per pixel, never scaled to a fraction, and hidden from screen readers:
  the label next to an icon names it.
- Sectors' icon is a disk's surface as a grid of sectors, four across and three down: written ones solid, free ones hollow (the mockup's
  icon sheet, `mockups/phase-3.html`). Its large grid has a two-cell gap in the middle of the row, where the mockup's has one,
  so the art stands centred on its 24 cells as the others do (an even width can't centre on 24 cells with an odd one); its small one is the mockup's.
- Bitmap's icon is a framed picture. Its large grid is the mockup's (`#bitmap-icons`): a patch of checks and a stroke rising across it
  in a double frame, its rows made whole (some of the mockup's stopped a cell short of the frame). Its small one is redrawn: in the
  mockup's double frame the picture had too little room to read at 2x, so it has one frame, round a box of checks and the stroke.
- All four project folders (web, addons, engines, tools) use the folder icon.
- The Control Panel's icon is the one icon with no label beside it: in the phone's header it is a 44px button named Control Panel
  (`aria-label`), the 32px icon centred in it, and inverse video (its inside turned with it) while pressed and while its sheet is open.

## Brand assets

`pnpm branding` exports the approved mark, horizontal and stacked lockups, transparent PNGs, and browser icons into `branding/`
and `public/`. `branding/README.md` lists their use and `branding/index.html` is the visual guide. The mark's geometry is shared
by the live site, the asset exporter and the link-preview renderer; the non-cat icon grids stay separate.

- SVG masters are single-colour vector paths with transparent counters, for black print, reversed white, or a phosphor colour.
- Wordmarks use the existing VT323 in outlined form; the live site's studio name remains DOM text with its bundled font.
- The preferred favicon is `/brand/favicon.svg`, with an ICO fallback, an Apple touch icon and 192px/512px browser bookmark icons.
  The favicon has a dark plate so the green mark is legible on either browser-bar background. Amber and white SVG variants are
  also exported, into `branding/icons/` only. The web manifest uses `display: browser`; it adds bookmark artwork, not an app shell or offline behaviour.

## Desktop

- A menu bar across the top, paper, 44px over a 2px rule of ink: the cat menu, then the menus of what is in front, and on the right the
  language menu and the clock (the approved mockup's `Jelly-OS 1.0` there was left out: the clock stays). The language menu's title is
  the page's language as a code, `EN` or `FR` (named `Language: EN`, `Langue : FR`), and its drop is the two languages as radio items,
  each named in its own words with its `lang`: `English`, `Français` (see Languages).
  - **The bar follows the front window**, as a classic desktop's does (`menuIds` in `app/os/desktop/menubar/use-menus.ts`). In front is
    the window on top of the stack, or the desktop itself: when no window is open, and when its icons or its bare surface were clicked
    or took the focus since a window last did (the window on top then shows no stripes: none is active). A window that opens, or is
    clicked or focused, takes the front back. A menu is shown only where one of its items can act there, and an item only where it can
    act at all; one that can't act now (nothing selected) is shown in the dim ink, not hidden. The map:

    | In front | Menus between the cat and the language | Their items |
    | --- | --- | --- |
    | The desktop | File, View, Special, Window (while a window is open) | File: Open (the selected icon). View: Clean Up |
    | A folder with projects (Web, Addons, Engines, Tools) | File, View, Special, Window | File: Open, Get Info (a project selected), Close Window. View: by Icon, by Name |
    | Another folder with items (Jelly HD, Projects) | File, View, Special, Window | File: Open, Close Window. View: by Icon, by Name |
    | The empty Trash | File, Special, Window | File: Close Window |
    | A text window (the studio's Readme, a project's Readme, the legal notice) and Contact, the Lab, the Terminal | File, Edit, Special, Window | File: Close Window. Edit: Copy, Select All |
    | Bitmap | File, Edit, Special, Window | File: New, Save as PNG..., Close Window. Edit: Undo, Copy (the picture) |
    | Any other window (Info, Screenshots, Control Panel, Sectors) | File, Special, Window | File: Close Window |

    The cat menu, in every case: About (a dialog naming the OS, its version and the studio, with its credits behind the cat: see
    the alert below), the legal notice (`Legal notice`,
    `Mentions légales`: its window, see Mentions légales) and Control Panel. Special, in every case: the three phosphors, CRT effects
    (scanlines and glow on, or every effect off), Dither pattern, Sound (a check item, see Sound), Restart and Shut Down... Window: the
    open windows in the order they opened, the one in front checked (none while the desktop is). Open and Get Info act on the selection
    in front (a desktop icon on the desktop, an item of the folder in front), Close Window on the window in front. Clean Up puts the
    icons back on their default layout and forgets the saved one, dim while there is none. Copy puts the text selected in the window in
    front on the clipboard (in the field it last had the focus in, else the page's selection inside the window; dim with none, and
    in an e-mail field, whose selection a page can't read); in Bitmap, Copy is the picture, and never dim once the window's code is there (see Bitmap). Select All
    selects the whole of that field or text, or the window's first, and puts the focus there. A press on the bar leaves a selection where it was (the bar can't be selected), so both read it as it
    stands when the menu opens.
  - Removed, as doing nothing: Edit's Undo, Cut and Paste and the all-dim Edit menu (Undo had nothing to undo, and comes back in
    Bitmap's Edit, where it has; Paste reads the
    clipboard, which a browser lets a page do only behind a permission prompt; the fields keep the keyboard's own Cut, Paste and Undo),
    View's two items on a window that isn't a folder, Get Info where a folder holds no project, Open where nothing can be selected,
    Close Window with no window in front, and the Window menu's `No windows`.
  - A menu opens on a click and while one is open, hover moves between them; ↑ ↓ ← → move, Enter picks, Esc closes. A checked item has a
    6px square at its left. An open menu's title is in inverse video. The drop-down is paper in the windows' 2px frame of ink, with a
    hard 4px shadow of ink; its items are 34px, the highlighted one in inverse video, the separators a dotted rule of ink.
  - Restart closes every window and boots again (see Boot); Shut Down... asks first (Cancel, Shut Down), then shows the shut-down
    screen, and a click restarts.
- The desktop is the coarse stipple (see Screen; a Control Panel setting turns it off). Its icons stand on a grid
  (`app/os/desktop/surface/icon-grid.ts`) of 128x112 cells laid from the desktop's top-right corner, flush with its top and right
  edges, so a column is counted from the right edge and keeps its place when the window is resized. In a cell, 10px down, the icon at 3×
  stands on the foot of a box as tall as the tallest (51px), so the labels line up across a row; its label is 8px under it, on 30px
  lines, and 23px clear of the icon under it. A label sits on a patch of the tube's black and never wraps: a nine-letter one
  (`Corbeille`, `Lisez-moi`) is 109px, 9px clear of the cell's sides. Six rows fit a 1280x720 screen's desktop, seven a 1440x900 one,
  eight a desktop 896px tall (a 1280x942 screen), four the smallest (768x520).
  - The default layout is a desktop's: down the rightmost column from the top (Jelly HD, Projects, Readme, Terminal, Lab, Contact,
    Sectors), then down the next column to the left where the rows don't hold them all (two columns up to a desktop 895px tall, one
    from 896px), and Trash apart in the rightmost column's bottom cell.
    Windows keep clear of the rightmost column's 128px (zoom, cascade); the Readme the desktop opens with keeps clear of every column
    the default layout takes.
  - A press and a move of 4px or more drags an icon, with a mouse or a finger (the icons take `touch-action: none`): a copy of it
    follows the pointer over the windows (hidden from screen readers), the icon staying in its cell, selected, until it is let go. It
    then snaps to the cell its middle was let go in, inside the grid; on a cell another icon holds it goes to the nearest free cell
    (between the cells' centres; its own counts), so two never share one. Let go with the pointer over a window, it goes back to its
    cell: the desktop takes a drop only where it shows. The release makes no click. Shift and the arrows move the focused icon a cell,
    over taken ones, and stop at the grid's edge; that move doesn't look at the windows, so it can take an icon under one, as a
    window can be moved over one.
  - The layout is saved with the settings (`icons`: each icon's cell), the whole of it at each move, and drawn again on the next
    visit. A desktop too small for one of its cells shows the default layout instead and keeps the saved one for a larger window; a save from
    before an icon was added (Sectors, the eighth) keeps every cell it has, and the new icon takes its default cell, or the free cell
    nearest it when a visitor's icon stands there (the same rule as a drop), so no visitor's layout jumps the day an icon arrives;
    View's Clean Up (on the desktop) forgets it. The icons are placed by their cell in CSS (`right`, `top`) and the grid's size is read
    before the first paint, so nothing moves once they show.
- The desktop starts with the studio's Readme alone (`opening` in `app/os/desktop/windows/geometry.ts`, opened by `openDesktop`), on a
  first load, on Restart and when a window first crosses into the desktop's size; Projects and the Terminal open from their icons.
  It stands centred across the room left of the icons (every column their default layout takes: two on a desktop whose rows don't
  hold all eight, as at 1280x800, 1280x900 and 1440x900), as tall as the desktop less the same margin above and below (8px on the smallest desktop, about
  53px at 1280x800, 96px at most), as wide as the longest line of either language's lead (the French's 55 characters), in its large
  type where that room has the width for those lines and the desktop the height for the lead and the band under it, its compact type
  otherwise (a tablet held upright, 1024x768, 768x520), wrapped at the spaces where even that is too wide (768x520). It opens silent
  (see Sound) with the focus on its window, not its text, so no ring shows before the visitor has done anything. Opened from its icon,
  from Jelly HD or by `less ~/README`, it opens in the same place, and its text takes the focus. A desktop that remounts keeps its
  windows.
- The studio Readme opens with its lead (`README` in `app/core/studio.ts`): its name at 64px (double-struck), the rest of
  the lead at 32px on 40px lines, 20px down and 30px in from the window's body, each line as the file writes it where the window has the
  width, wrapped at the spaces where it doesn't; the compact type is 52px and 24px on 32px lines (`STUDIO_TYPE` in `geometry.ts`, which
  sizes the window by them). The window is sized once and keeps its size when the language changes, so it holds the
  lead of either language: the Readme as wide as the longest line of either (the French's 55 characters), and at least as tall as the
  lead that takes the most lines at that width (the French's, where its long line wraps and the English's lines don't) with a band of
  paper under it. The Readme's rest (`app/content/studio.md`, `studio.fr.md` in French) follows in the same window at 28px on 32px
  lines (24px in the compact type), drawn as a project's README is (see Readme), 52px under the lead, and shows under it from the
  start, the window being as tall as the desktop allows. The window scrolls, with the 1-bit scroll bar of a project's Readme window,
  and its text is a tab stop. Esc closes it.
- The Control Panel window's body is 560×240, wider where a language's words need it: the window grows as wide as its longest row
  (about 640 for the French Effects row) within the room beside the icon column, and taller where a row must wrap there, so the
  Language row stays in view; it measures when it opens, when the language changes and when it unfolds, and never shrinks what the
  visitor made larger. Five rows on a two-column grid (a 112px label in the dim ink, then the controls), 44px
  apart: Phosphor (radios), Effects (Scanlines, Glow, Flicker), Desktop (Dither pattern), Sound (one checkbox, `On`) and Language
  (radios, `English` and `Français`, each in its own `lang`). Phosphor, Effects, Sound and Language are the controls the phone's sheet shares (`app/os/controls/settings-controls.tsx`); the dither is the desktop's
  own. On the desktop a box is a 14px square in a 2px frame of ink, filled inside when checked; a radio is a pixel circle (a 2px ring of
  ink, a 6px dot), whose focus ring goes around its label, the circle being clipped. The phone's sheet keeps its own look.
- Windows are paper. The frame: a 2px line of ink, a 4px band of paper, a 42px title bar, then the body in a 2px line of ink of its own;
  a hard 6px shadow of ink down and right. Every window's size is its body's plus the frame (`framed`, `CHROME` in `geometry.ts`), the
  mockups' bodies grown for the 28px type, and no larger than the desktop less 8px all round when it opens. A window's title is
  worked out from what it holds each time it is drawn (`app/os/desktop/apps/titles.ts`: `Hundo Info`, `Infos de Hundo`, `Captures
  d'écran de Hundo`), so an open window takes the other language the moment the switch is used. The title is centred in a
  box of its own; in a window too narrow to centre it beside the boxes it moves left of centre, and only when even that leaves it too
  little room does it end in `…`. It never goes under the boxes. The window in front (none while the desktop is: see the menu bar) shows seven stripes of ink across its bar (2px every 5px), the title box and the boxes standing on
  paper in them; a window behind has a plain bar, its title unboxed. Three boxes on the right: collapse to the title bar, zoom, close,
  30px squares in a 2px frame with their glyphs at 2×, 4px apart, so their centres are 34px apart and each is a 24px target (WCAG's
  minimum target size, Lighthouse's `target-size`); pressed, inverse video. Focused by the keyboard, the bar draws its ring around the
  title, on a 3px halo of paper. A grip, a
  16px box with two diagonal lines, in the body's bottom-right corner resizes; the buttons at a window's foot keep clear of it. The
  Terminal's body is the tube's black, with the shell's phosphor and glow, inside the paper frame.
  - A new window cascades 26px right and 24px down from the one before, clear of the icon column and the bottom edge; a dialog
    stands centred, a little above the middle. A second open of a window brings it to the front.
  - A drag keeps 60px of the window in view across and its title bar on the desktop. The minimum size is 220×120.
  - Zoom fills the desktop less the icon column and an 8px margin; a second zoom puts the window back. Collapse leaves the title bar.
  - Keyboard: arrows on the focused title bar move the window by 8px, Shift+arrows resize it by 8px.
  - A window is a non-modal dialog (`role="dialog"`, `aria-modal="false"`). Focus goes into it when it opens, unless its app has
    already put it inside, and back to what had it before when it closes. Esc is the app's to handle.
- Folder windows have an info line (item count, view, over a 2px rule) and show their items by icon (96px, 72px under 730px tall), in
  the order the data lists them, in columns of 120px at least that share out the window's width, or by name, a list sorted by name with
  its kind (View menu), each row's icon the small one at 32px, the Kind column as wide as the folder's longest kind and 11 characters
  at least (`Outil de développement` is 22). An item's name wraps at its spaces; a word longer than the item (`Lorekeeper's`,
  `configuration`) runs a little past it. A selected
  item turns to inverse video whole, its icon with it, and a name running past the item keeps its inverse there, so no letter is lost. Both scroll bars are always there, as the mockup draws them, the grip where they
  meet (see Readme for the bar). When a folder opens, the focus goes to its first item, so the arrows and Enter work at once.
- Buttons are square: a 2px frame of ink on the paper, 36px tall; pressed, inverse video; dim ink when disabled. The default button has a
  second 2px frame, 2px off its edge; focused, it turns dashed, as every focus ring is.
- Dialogs have a double frame (2px of ink, 3px of paper, 2px of ink), the windows' hard shadow and no title bar.
  - An alert (Base UI's AlertDialog) is modal, at least 480×200: the icon beside the message, centred in the space above the
    buttons, the first line naming it, further lines in the dim ink, buttons at the bottom right.
    Focus is on the default button; Enter presses it. A click outside doesn't close it. It sits in the same place as a dialog window.
  - About's cat is a button, `Credits` (`Crédits`), drawn as the icon is (no frame: a hidden thing), with the dashed ring on keyboard
    focus; a click, Enter or Space shows the credits under the OS and the studio (`aria-expanded`), and again hides them. The credits
    are under a 2px dotted rule in the dim ink, 16px down: `Built with` (`Construit avec`, dim), then a row each, the name and its
    installed version at the left and the licence dim at the right (React, React Router, Base UI, zustand, VT323, gero:
    `app/core/build.ts`, read at build; README Build). The dialog grows down and keeps its 480px (the mockup's `#d-about` is 600px
    wide: at 480 the longest row, `VT323` and `SIL Open Font License 1.1`, still fits, and the cat doesn't move sideways under the
    pointer as it opens); OK stays the default button and the focus stays on the cat. About opens with them hidden every time.
- Selection: one click selects, a second click or a double click opens, Enter opens the focused icon.
- ↑ and ↓ move between icons and select, in the order a reader meets them as they stand (column by column from the right, each from
  the top), Home and End to the first and the last; Shift and the arrows move one (see the grid). A click on the bare desktop deselects. The clock is drawn on the
  client only (the page is prerendered).
- Type-to-select, as a list box does it, on the desktop's icons and in a folder's items (`app/os/desktop/typeahead.ts`): letters typed
  in a run, each within a second of the last, select and focus the first name from the focused one on that starts with them, in the
  page's language, case and accents aside; one letter, or the same letter again, steps to the next name starting with it, round to the
  first. A run starts with a letter or a digit; inside one, a space or a mark counts too (`Jelly HD`, `Lisez-moi`). Never with Ctrl,
  Cmd or Alt; any other key (an arrow, Home, Enter, a lone `?`) ends the run and keeps its own job. It lives on the items, so a text
  field's keys never reach it.
- Focus rings are a 1px dashed line in ink on paper and in the phosphor on the tube's black.
- The boot screen is the dark tube: its name, `Jelly-OS 1.0` (the page's `h1`), and `Starting up` are in the page as visually hidden
  text (`sr-only`), for readers and crawlers, and nothing is painted. It is the page's first paint on a computer, and what shows until
  the desktop's code is there when no boot plays (a later load in a tab, a window widened past 768x520, reduced motion): no wait of its
  own, the desktop shows as soon as it can. The first load in a tab and every Restart play the boot over it (see Boot). The shut-down
  screen is one button, "Click to restart".

## Boot

The first load in a tab and every Restart play an old-school start-up over the tube (`mockups/boot.html`, sequence A; the decisions are
in `docs/boot-plan.md`). Its code is `app/os/boot/`, a chunk of its own that a wide screen fetches with the desktop's; a phone never
asks for it and has no boot.

- **The sequence.** From a page load, 3124 ms after the page has hydrated: the first paint is the dark tube and stays so until then
  (the user chose the dark tube and the full power-on, "(a) Dark tube, full power-on"); dark (260 ms); a dot, a line and the raster opening (700 ms); the log (2164 ms); the desktop. No boot
  screen after the log: if the desktop's code isn't there yet the log holds, complete, on the dark tube until it is. From Restart, 3644
  ms: the picture, the desktop or the shut-down screen, closes to a bright line and the line to a dot first (520 ms), then the same. A
  restart swaps the desktop for the dark boot screen while the tube is dark, under the cover.
- **When.** Once per visit in a tab, read from the load and with nothing stored (`app/os/boot/policy.ts`): the load that starts the
  site's run of pages in the tab plays it (a fresh tab, a new tab from a link, a link from another site), and a reload, Back or
  Forward (a tab the browser restores or duplicates counts as one), a page opened from a link in the same tab, an address typed again and moving between the OS's pages don't replay it, and
  get the dark tube until the desktop is there. A tab that left for another site and comes back by a link or an address (not Back)
  plays it again; without the Navigation API, a new tab opened from the site's own link plays none. A page the browser prerenders
  holds the dark tube and decides once it is shown, so nothing plays unseen. Restart
  and the shut-down screen's click play it every time. A window widened past 768x520 plays none. Under
  `prefers-reduced-motion` none of it plays, on a load or on Restart.
- **Skip.** A key or a click ends it at any point once it has started (the boot's code is here, a moment after the page has hydrated), and the desktop shows as soon as its code is there. The key or click is the boot's: it doesn't also reach the desktop under the picture, and a restart skipped before the tube is dark still starts the desktop afresh. A
  lone Shift, Control, Alt or Meta, a browser shortcut (Ctrl, Cmd or Alt with a key) and a held key don't count, and neither does the
  click or key that started a Restart. The boot takes no focus and traps none.
- **Screen readers.** Every layer of the boot is `aria-hidden` and none is a live region: the boot screen (the page's `h1`, `Jelly-OS 1.0`,
  as hidden text) stays mounted under it, so the name is in the page all along and the log is never read.
- **The layers**, over the dark tube and under the CRT's scanlines (`.boot-fx`): an opaque black cover while the tube is off or
  warming up, two black bars closing the picture, a brightness layer (the phosphor at up to 32% inside the raster's band, settling over
  700 ms, with the text's glow widening to `0 0 8px` for as long), a beam (a 2px line, a 4px dot, with a bloom of its own) and the log.
  Layers with no text but the log; nothing is scaled or warped, and the log is DOM text.
- **The log**: 20px on 24px lines (the shell's size before the desktop's 28px), in one corner, 22px from the top and 28px from the left.
  A `Jelly-OS 1.0 tty1` banner (the shell's own login line) typed at 16 ms a character, then a label (dim, padded to 12) and its value,
  one line after another: `Memory` (`navigator.deviceMemory`), `Processors` (`navigator.hardwareConcurrency`), `Screen` (`screen.width x
  screen.height`) and `Clock` (the shell's `date`), which are the visitor's own machine, read once when the boot starts and kept nowhere
  (the two counts are floors: `at least 8 GB`, `at least 10`); `Jelly HD` (the file system's own files and directories, counted node by
  node as the walk goes: 22 and 25), `Projects` (`19: web 4, addons 11, engines 1, tools 3`) and `Lab` (`gero 0.5.5`), the OS's. A value
  the browser doesn't give is `-`. Then a blank line, `Starting up` (dim) and a block cursor that blinks. No line says OK or passed:
  nothing is tested. The log is in the page's language (`app/os/boot/text.ts`): in French `Mémoire`, `Processeurs` (the longest label,
  11 characters), `Écran`, `Horloge`, `Jelly HD`, `Projets` and `Labo`; `au moins 8 Go`, `fichiers 22, dossiers 25`,
  `19 : web 4, addons 11, moteurs 1, outils 3` (the folders as the desktop names them, in lower case) and `Démarrage`. The shut-down
  screen and the boot screen's hidden line are in it too.
- **Largest and first contentful paint are the boot's, honestly.** The first paint is the dark tube, so nothing is painted until the
  log's first character, about 1.1 to 1.2 s from the navigation in real Chrome, and the largest contentful paint is the desktop's first
  large text (the studio Readme's name, `Jellycat Studio`, in the Readme the desktop opens with) at about 3.3 s. Nothing is painted invisibly, or covered, to look earlier: the boot screen's text is
  `sr-only`, which paints nothing. The log is one block of inline text, never a block per line, so it isn't the largest paint itself;
  the effects hold no text; the cursor is a fresh element for each place it stands (one element moving as the text grew was a layout
  shift of 0.0007). CLS is 0.
- **What CI holds.** `lighthouserc*.json` hold CLS at 0 on both presets, and on the desktop preset performance at 0.9 and an LCP of
  1000 ms. That LCP is Lighthouse's throttled estimate (0.7 to 0.8 s here), which says little about the visitor: its throttling model
  doesn't see that the desktop's text appears after the boot's timers. The honest bound is observed, in real Chrome unthrottled:
  `e2e/boot.spec.ts` holds the first load's largest contentful paint under 4.5 s (3.1 s of boot, the desktop's paint after it, and
  room for a slow runner; measured 3.3 s) and its first contentful paint after 0.5 s, so a boot that quietly got longer, or a text
  painted early out of sight, fails. Lighthouse's own throttling can't be switched to observed without the 0.9 performance floor
  failing (an observed 3.3 s LCP is far down Lighthouse's desktop scoring curve, on a metric that weighs 25%).
- **Sound.** Silent on a page load, which has had no click for the audio to wake on, though sound is on by default: the browser lets
  no page make a sound before a click or a key, and a click or a key during the boot skips it, which skips the beep too. So a first
  load never beeps. `post`, one short beep, plays when the log prints `Starting up` on Restart, after the rising tone, the click on
  Restart having woken the audio (see Sound).

## Phone

On a phone Jelly-OS is a page that scrolls like any site, in the same phosphor (`mockups/phosphor-phone.html`; the decisions are in
`docs/phone-plan.md`). The document scrolls, not a box inside the screen, so the browser's bars hide on scroll and back restores the
position. Nothing on it needs a keyboard. Its code is `app/os/phone/`; the README's text is the shared `app/os/readme/`.

- Text 20px on 24px lines (the shell's size before the desktop's 28px). The page is the tube's black (`--phosphor-bg`), the text the
  phosphor, the glow on all of it. It sits outside `Crt`: `Crt`'s `overflow: hidden` makes it a scroll container, and a sticky header
  sticks to its nearest one.
- The page's CRT layer (scanlines, vignette, flicker) is `position: fixed` over the viewport, `100lvh` tall so it still covers while
  iOS hides its toolbar, so the page scrolls under it. It has no rounded corners (no screen has), takes no clicks and is
  hidden from screen readers. The desktop's layer stays absolute inside `Crt`. While a dialog is open the page's layer
  goes, since the dialog brings its own: two would double the scanlines over the dimmed page.
- A column at most 640px wide, centred, with a 16px gutter: a phone sideways or a small tablet gets a centred column, and the header's
  content lines up with it.
- The header, on every page: the desktop's menu bar, sticky, 44px tall with a 1px rule under it. On the left the cat at 2× and
  `Jellycat Studio`, a link home; on the right the language switch, the other language's name in its own words (`Français` on an
  English page, `English` on a French one, with its `lang`), then the Control Panel's button (see Icons). All are 44px targets; the switch
  is inverse video while pressed.
- The home page: `Jellycat Studio` as the `h1` (40px), the studio Readme's lead as one paragraph (its name and its contact line left
  out), and `contact.txt`'s three rows (Email, GitHub, LinkedIn; `E-mail` on a French page) as a dim label and an underlined link. Then
  the folders and the Readme as tabs that jump to each, in a navigation labelled `On this page` (`Sur cette page`; `Web 4`, `Addons 11`,
  `Engines 1`, `Tools 3`, `Readme`, in French `Moteurs 1`, `Outils 3`, `Lisez-moi`: a 36px framed link, a folder's count dim, the tabs
  wrapping onto a second row in either language; `Link to="#<folder>"`, so back after a tab works as after any move). Each folder is a section with an
  `h2` title bar in inverse video (the folder icon inverted, its name, `11 items` or `11 éléments` as the folder window's info line says it), 32px
  tall and sticky under the header while its projects scroll by, then the projects as cards in the data's order. After the folders, the
  studio Readme's rest (`app/content/studio.md`) under a title bar of its own drawn as a folder's (the document icon inverted, `Readme`
  or `Lisez-moi`, no count), the text as a project's page draws its README, without the pane: its headings `h3`s under the bar's `h2`. Below it come
  the sections of `app/os/phone/home-sections.ts`, drawn the same way (a title bar in inverse video with its icon, then cards, without
  an item count): the Lab's is `Lab` (`Labo`; the flask inverted) with one card, `Gero Lab`, its kind line `gero-lab.vercel.app` (dim)
  and its line `Browser playground for the Gero VM.` (`Bac à sable dans le navigateur pour la VM Gero.`), the first line of gero-lab's
  README. The card's name links to `https://gero-lab.vercel.app`
  in a new tab, as every https link does, its hit area the whole card. The Lab itself is the desktop's only. The section's icon is
  drawn at 32px as the folders' are; the phase 2 mockup draws the three at 16px, where `mockups/phosphor-phone.html` and the shipped
  folder bars have 32px.
- A card has a 1px frame and the hard 3px shadow in the dim tone (the phone keeps the tube's frame, not the desktop's paper): the
  name (24px) with a pixel arrow, the kind (dim), the
  description, and `3 pictures` (`3 images`, dim) when it has some. The kind and the description are the page's language's (`projectIn`). The name is the card's one link, its hit area the whole card; the description
  is text outside it. Pressed, the card is inverse video; keyboard focus draws the dashed ring around the card.
- A project's page: `< Web`, a 40px-tall link back to the home page at that folder (`/#web`); the name as the `h1`, the kind (dim),
  the description. Stack, Link and Source (`Technologies`, `Lien`, `Source`) as the Info window lists them, between two 1px rules; an
  unknown Link or Source is `-`. The labels' column is 8 characters, or the longest label's where a language's runs longer
  (`Technologies`); the contact rows' share the rule. Screenshots (`Captures`), when it has some: an `h2` with the count at the right, then the pictures stacked, each in its own colours in a 1px frame
  with its alt text as the caption (three lines at most, hidden from screen readers, since the picture's button carries it). A
  desktop picture takes the column's width, a phone picture half of it, centred. Pressing one opens the viewer (see Viewer). The
  first picture loads eagerly, the rest when they are near.
- The README in the shell's double-bordered pane (`border: 4px double`), its path (`~/projects/web/hundo/README`) set in the top
  border and hidden from screen readers, the pane a section labelled README. It is drawn as everywhere (see Readme); a link to
  another project moves to its page in the browser. When the README's chunk could not be loaded the pane says `README: could not
  be loaded` (`README : chargement impossible`).
- Previous and Next (`Précédent`, `Suivant`: a project), in a navigation labelled `Projects` (`Projets`): the neighbouring projects in the data's order, two framed buttons (1px, the hard 3px shadow, 56px tall at
  least), Previous with its arrow at the left and Next at the right; at the ends the missing one is left empty.
- The footer, on every page: `Jelly-OS 1.0` in the dim tone on the left and the legal notice's name in the page's language on the
  right (`Legal notice`, `Mentions légales`, with no `lang` of its own), an underlined link in the dim tone to `/legal-notice`, under a
  1px rule. `Jelly-OS 1.0` is a button (drawn as the text, a hidden thing; inverse video while pressed and while its sheet is open)
  that opens the About sheet.
- The About sheet: drawn as the Control Panel's (below), its title `Jelly-OS 1.0`, then `Jellycat Studio`, the build's `Commit` and
  `Date` (the same words in both languages; a dim 8ch label column, the values as `uname -v` says them, the date in `date`'s format
  and the page's language) and, 12px down, `Built with` (`Construit avec`, dim) and the credits as About's (a name and version at the
  left, the licence dim at the right). A tap on the page behind, Esc, Android's back gesture and the close box close it; the focus
  goes to the close box and comes back to the footer's button. Its code is in the Control Panel sheet's chunk (`app/os/phone/sheets.ts`),
  fetched once the browser is idle: nothing of the desktop's loads for it.
- The Control Panel's sheet: a window docked at the bottom, 8px from the screen's edges and at most 640px wide, with the window's
  1px frame, the hard 3px shadow in the dim tone and an inverse title bar (`Control Panel` or `Panneau de configuration`, and a close box (`Close`, `Fermer`): the desktop's glyph in a dark square, a 44×32
  target). Under it the desktop Control Panel's Phosphor (Green, Amber, White), Effects (Scanlines, Glow, Flicker), Sound (`On`) and Language (`English`, `Français`) in 44px rows;
  the Dither pattern is left out, a phone has no desktop. The labels' column is 8 characters, or the longest label's where a
  language's runs longer (`Phosphore`); in French, Effects' third box (`Scintillement`) wraps to a row of its own under the first. It is a modal dialog: a 1-bit dither dims the page behind it, and a tap on
  that, Esc, Android's back gesture or the close box closes it; focus goes to the checked phosphor (a frame after it opens, once the
  radio group knows its radios, so the arrows move from the first press) and comes back to the header's button, iOS included,
  where a tap doesn't focus the button. It appears and goes at once, as a window does: no slide. The settings are the desktop's, so a choice holds on both.
- Pressed, a folder tab, a card, the back link, Previous and Next and the Control Panel's button are inverse video (the dim tone
  inside them turns with it); the other links and the pictures' buttons show nothing. Every tab stop shows its focus on keyboard
  focus only: the desktop's 1px dashed ring, 2px off its edge (a card's, 4px off, around the card). The phone's only text fields are
  the contact page's (see Contact).
- Landmarks: the header, `main`, the footer, a `nav` for the folder tabs and one for Previous and Next. One `h1` a page; an `h2` per
  folder and for Screenshots; the README's own title is an `h2` and its headings `h3`.
- No smooth scrolling, and no motion but the flicker, which is off by default and never runs under `prefers-reduced-motion`.

## Shell

- Text 28px on 32px lines, the desktop's windows' size, where the mockup has 20px on 23px: names one above the other (`ls`, `tree`,
  browse's rows, the `open` card's buttons) are then 32px targets. The status bar is 32px; a full-screen view's pane title sits on its
  double border, its 32px line centred on it. A name on a line of several (`ls`, the welcome's `Try:`) never breaks over two lines.
- Prompt `guest@jellycat:<path>$`, a block cursor (hollow when the shell isn't focused), a status bar in inverse video:
  `[jellycat] 0:jsh*` on the left, the path and the clock on the right.
- The input is a real, labelled `<input>`, 1px and clear, with a font size of 16px so iOS doesn't zoom in; the prompt's own text is
  what shows. A tap on the screen focuses it. Tab completes a line being typed; on an
  empty line, and with Shift, it moves the focus as anywhere else, so the keyboard can always leave the prompt. ↑ ↓ walk the
  history, Ctrl-C abandons the line (`^C`), Ctrl-L clears the log and Ctrl-U the line.
- Every name in the output is clickable and runs the command it stands for, so the shell works without typing. A project's name
  (in `ls` and `tree`) opens it; a README's name pages it. A command is a `<button>`, a project's name an `<a href="/projects/<slug>">`;
  pressing one keeps the focus where it was. An address (https, the e-mail) and a link in a README's text are underlined; a name
  in a listing and a command aren't. Hover is inverse video.
- The output is `role="log"`. The first paint is the welcome and the prompt; the typed login (banner, `jellycat login: guest`, last
  login, welcome) plays on `logout` and `exit` only, and any key or click skips it, as does `prefers-reduced-motion`.
- Unlisted, as `more` and `exit` are (left out of `help`, completed by Tab, so `d` and Tab shows `date  dmesg`): `dmesg` prints the
  boot's log, which the boot keeps from screen readers: the banner `Jelly-OS 1.0 tty1`, then each label (dim, padded to 12) and value
  as the boot prints them (`app/os/boot/facts.ts`), the machine read as the line runs (a value the browser doesn't give is `-`), Jelly
  HD's count, Projects and Lab, no `Starting up`; `uname -v` prints the build, its commit and its time in `date`'s format
  (`d74a2b3 Tue Dec 01 2026 19:21:13`; README Build), while `uname` and `uname -a` print what they did; `uptime` prints the time now
  and how long since the desktop started in this tab (its first start, its last Restart; kept in memory only) as procps writes it,
  less the load average a browser doesn't give (`19:41:07 up 4 min, 1 user`, `up 1:05`, `up 2 days, 1:05`; in French `en marche
  depuis 4 min, 1 utilisateur`, procps having no French of its own for that line); `sectors` and `bitmap` open the game and Bitmap
  (Bitmap's second door, as it has no desktop icon), print `opened Sectors`, `opened Bitmap` (`Secteurs ouvert`, `Bitmap ouvert`) and
  end the line, as `gero` does;
  a shell with nothing to open says `sectors: the game is not available here`, `bitmap: Bitmap is not available here`.
- `gero` opens the Lab and prints `opened Lab`; `gero run <program>` opens it on that program and runs it (a run still going is
  ended first, as Run does); `gero help` lists the programs, each a name that runs it. A name the Lab doesn't have is
  `gero: no program named <name>`, and the programs' names (fetched the first time `gero` is typed) complete with Tab. A shell
  with no Lab to open (Storybook, the tests) says `gero: the Lab is not available here`.
- The shell fills its box, the Terminal window on the desktop. The host plugs in through props: `onOpenProject`, `onPage`, `onView`,
  `onOpenLab`, `onOpenSectors`, `onOpenBitmap`, `onLabPrograms` and a full-screen slot for `browse`; without one it shows a placeholder that says so. A full-screen view gets every key typed, none reaching the prompt behind it.
- The status bar's clock is client-only: it is not in the markup the server renders.
- Messages read like a Unix shell's (`jsh: foo: command not found`), never chatty.
- In the page's language (`app/core/shell-text.ts` for what a command prints, `app/os/shell/text.ts` for the rest). The commands, their
  options and arguments, the paths, the prompt, the banner, `jellycat login: guest` and the status bar are names and stay as they are;
  `help` keeps its 18-character column, its placeholders and descriptions in the language (`cat <fichier>     afficher un fichier`).
  French messages read as GNU's French: the program, its colon, then the message, its own colons after a no-break space
  (`jsh: foo : commande introuvable`, `cd: README : N'est pas un dossier`); `date` and the last login are GNU's French dates. The key
  bars' caps name the keys as a French keyboard does (`Entrée`, `Espace`, `Ret. arr.`); the keys are the same.
- A switch of language redraws the log: the welcome in the new language, the session (its directory and history) kept; a page open in
  the pager closes, its lines having been read in the old one, and a first `gero` still waiting for the programs' names is dropped, as
  after `clear`. `lang en` or `lang fr` ends its line when it changes the language: what follows would run in the old one. The
  Terminal's lines when it opens a window name it as its title bar
  does (`opened Hundo Readme`, `Lisez-moi de Hundo ouvert`).
- `browse` is full screen: two panes in double borders, titles set in the border, a key bar at the bottom. It opens in the
  directory the prompt was in, and the status bar shows the directory it is in (the slot's `setPath`) until it closes. Enter on a
  README or a file pages it; `q` there comes back to `browse`, and `q` in `browse` returns to the prompt as it was. The key bar wraps
  on a narrow Terminal: the French one takes two rows at the Terminal's own 640px, one when it is zoomed.

## Viewer

- A project's screenshots open in a viewer: a window on the desktop, a full-screen dialog on a phone (below).
- The picture is shown whole, scaled to fit, in its own colours, with the CRT layer on top; on the desktop it sits on the tube's black in
  a 2px frame of ink, in the paper window. Desktop-sized and phone-sized pictures
  share one window, which keeps its size from one picture to the next. The picture box is fixed, so the buttons stay put.
- The count (`2 of 3`, `2 sur 3`) is in the window's info line. The caption is the picture's alt text, kept to two lines.
- Previous and next are buttons with pixel arrows; ← and → work too. At the first or last picture the control is dim. Esc closes
  the window.
- In the desktop's Terminal, `view <project>` opens the viewer's window and prints `opened <Name> Screenshots`.
- The phone's viewer (`app/os/phone/viewer-dialog.tsx`) is a native modal `<dialog>` that fills the screen, labelled `<Name> Screenshots`
  (`Captures d'écran de <Name>`, the desktop viewer window's title) and opened on the picture that was tapped. The pane is a 4px double border with the name set in its top edge on the left and the
  count (`2 of 3`, a polite status) on the right; the picture is shown whole inside it with its caption (the alt text, hidden from
  screen readers, who have it on the picture) right under it. Under the pane, three 44px buttons in a row: Previous and Next
  (`Précédente`, `Suivante`: a picture) with pixel arrows, dim (`aria-disabled`, so the focus stays on the button pressed) at the ends, and Close (`Fermer`), which has the focus when it opens.
  ← and → work from anywhere in the dialog; a swipe of 40px or more, further across than down, on the picture steps (the box is
  `touch-action: pan-y pinch-zoom`, so a vertical pan and a pinch stay the browser's). Esc, Android's back gesture and Close return to
  the page, with the focus back on the picture that opened it. Back in the browser leaves the page, and the viewer with it. It
  appears and goes at once.
- The phone's dialogs (the viewer and the Control Panel's sheet) share one component, `app/os/phone/dialog.tsx`: `showModal()` on
  mount gives the top layer, the focus trap, the inert page behind, Esc and the back gesture; the page's scroll is locked while one is
  open (`overscroll-behavior: contain` on the dialog keeps iOS from scrolling the page behind it); each carries its own CRT layer
  (`crt-overlay`, `crt-flicker`, over the whole screen, taking no clicks, hidden from screen readers), since the page's layer sits below
  the top layer. The sheet's window is docked inside a full-screen dialog
  (8px from the screen's edges, at most 640px wide, a 1px frame and a hard 3px shadow in the dim tone); the dialog's
  background is a 1-bit dither of the tube's black at 72% (a 2px checkerboard), which dims the page behind it. Its title bar is 32px in
  inverse video, with the close box on the right, the desktop's glyph in a 22px dark square inside a 44x32 target. Under it the
  Phosphor, Effects and Sound settings the desktop's Control Panel has, in rows 44px tall with 16px boxes. The viewer and the sheet
  click as they open and as they go (see Sound).
- The Info window and the `open` card list Stack, Link, Source and Screenshots, and the card a README row after them. An unknown
  Link or Source is `-`; a project with no pictures has no Screenshots row. In the Info window the labels' column is 11 characters, or
  the longest label's where a language's runs longer (`Technologies`), and the window is as tall as its sheet, in either language.

## Readme

- Every project has a README, 250 to 500 words: one `#` title, `##` headings, paragraphs, one-level lists, code spans and links.
  In the file system a project is a directory holding it, `~/projects/<folder>/<slug>/README`.
- A README is read in the page's language: in French, `app/content/readme/fr/<slug>.md`. Every README has its French, and nothing
  falls back to the English (a project with no French README fails `app/core/readme-fr.test.ts`). The French has the English's blocks, code spans and links in the same order, its sections are `Comment c'est construit` and
  `Comment c'est vérifié`, and `fr/<slug>.sha256` beside it is the hash of the English it was translated from
  (`app/core/readme-fr.test.ts` holds all three). The path stays `README` in both languages. When the language changes, an open Readme
  window keeps the old language's text, scrolled where it was, until the new one's chunk is in; a chunk that failed is tried again.
- The studio's own Readme, `~/README`, is a lead (`README` in `app/core/studio.ts`: lines of text, the address a link) and a rest
  (`app/content/studio.md`, in the same subset without the title, `STUDIO_REST`). `cat` prints the lead, a blank line, then the rest
  as a README is printed; its name in `ls` pages it, as a README's does. In `browse` the right pane shows both.
- It reads the same everywhere. A heading keeps its `#` or `##`, a list item its `-` and a code span its backticks, drawn dim by
  CSS so the HTML holds only the words, in real headings, lists and `code`. A blank line comes before each heading and between
  blocks; an item's text hangs. An https link opens in a new tab; a link to `/projects/<slug>` opens that project, as its name
  does elsewhere.
- Desktop: the Info window, sized to its content, ends with a default button, Open Readme (Enter works too). It opens
  `<Name> Readme`, a text window that scrolls. Its scroll bar is 1-bit and always there: 16px, a track dithered in ink (a 1px checker),
  a paper thumb in a 2px frame, square boxes at the ends with stepped arrows of ink (five rows, 10px wide at most), the last box twice as
  tall for the grip under its arrow. The desktop's other scroll boxes (a folder, the Lab's editor and output, the contact form and its
  notice) have the same bar. Esc closes it. The window takes the focus, shown by its striped title bar; opened by a click, the text
  has no focus ring of its own. Reached by the keyboard (Tab, or opened with Enter), it shows a 1px dashed ring inside it, where
  the mockup has none: the window's own boxes are tab stops too, and without it the step from them to the text showed nothing.
- Shell: `cat` prints it. `less` (or `more`) pages it full screen, like `browse`: the path in the top border (cut with `…` when
  long), the position on the right (`top`, a percentage, `end`), the key bar `j k` scroll, `Space b` page, `q` quit; the arrows,
  Page Up/Down, `g` and `G` work too. `q` goes back to where it was opened, the prompt or `browse`.
- The `open` card's README row shows the path and runs `less`. In `browse`, a project's directory shows its card and its README
  the text; Enter on the README pages it.
- In the desktop's Terminal, `less` opens the README's window (on `~/README`, the studio's Readme window); any other file is printed, as `more` prints a file that fits. From `browse` in the Terminal a README or a file pages inside the window, so `q` comes back to `browse`.
- Phone: the project's page shows it in the shell's double-bordered pane (see Phone); a link to another project moves to its page.
- `/projects/<slug>` prerenders the phone's page: the project's facts as a list and the README in the pane, with the desktop's boot
  screen beside it. That is the text phones, crawlers and link previews read. The project's name is the page's `h1`, the README's
  title its `h2` and its headings `h3`.

## Sound

- A few system sounds, generated in the browser with Web Audio (`app/os/sound/`): square and triangle oscillators through short gain
  envelopes, one fixed, moderate level. No audio file, no sample, nothing fetched, no `AudioWorklet`; nothing taken from another
  system's sounds. The cues are data (`cues.ts`) and the synth that plays them a chunk of its own, fetched once sound is on.
- On by default, for a visitor who never chose; a saved choice wins (`sound` in the settings store; no `<html>` attribute, since nothing
  about it shows at first paint). A visitor who changed any setting before sound turned on by default has `sound: false` saved with
  the rest, and keeps it off: the store can't tell that from a choice. It is switched in the Control Panel and the phone's sheet (a
  Sound row, one checkbox `On`) and in Special's `Sound`. On by default doesn't mean heard at once: nothing plays before the first
  click or key (see Never autoplaying).
- The cues, each doubling something on screen, so a sound never carries meaning alone:
  - the alert's beep when About or Shut Down... appears;
  - a short high click when a window opens, a lower one when one closes, only when a click or a key came half a second before (the
    browser's Back between two projects is silent; one click that swaps a project's Info window for another's usually clicks twice); none for
    the Readme the desktop opens by itself at start (the first window from none opened), nor for the windows Restart and Shut Down clear, which have their own tone;
  - a rising tone on Restart, from the menu or from the shut-down screen's click, a falling one on Shut Down;
  - a short beep, `post` (a square at 1175 Hz with a triangle an octave below, 70 ms), when the boot's log prints `Starting up`: with
    sound on, and so only after a click or a key has woken the audio (on Restart), never on a page's first load, whose boot no click
    can reach without skipping it; a skipped boot doesn't play it;
  - on the phone, the high click when the viewer or the sheet opens and the lower one when it goes (not when a turned phone swaps
    the layout under it);
  - turning Sound on plays the high click;
  - in Sectors, each from the game's cue register: `step`, a short tick (a square at 1568 Hz, 18 ms), for a move, a pointer's run,
    and an Undo; `bump`, a low blip (a triangle falling from 196 to 147 Hz with a square an octave below, 90 ms), for a move, a
    run, an Undo or an Enter the game refuses; `done`, two rising notes (a square at 784 Hz then 1047 Hz, each with a triangle an octave
    below, 260 ms in all), when a disk's last free sector is written. Loading a disk plays nothing.
- Never autoplaying. The `AudioContext` is made by a click or a key and by nothing else: by the click that turns sound on, or by the
  first click or key after a reload with sound saved on (a finger going down, which may be a scroll, and Esc don't count: they
  don't activate the page for the browser). Until then the page is silent, and nothing a page does by itself (a window
  opened by its address, say) makes one. It is kept, and suspended when sound goes off. Where Safari has `navigator.audioSession`, its
  type is `ambient`: the ring/silent switch mutes the page and its sound never stops the visitor's music.
- Reduced motion doesn't touch it: a sound is not motion.

## Lab

Gero's programs run in the browser (`mockups/phase-2.html`, `#d-lab`; the decisions are in `docs/phase-2.md`). A desktop window
only: it has no address and no phone version, where the home page has one card to Gero Lab (see Phone). Its code is `app/os/lab/`,
a chunk of the desktop's loaded when the window first opens; the module it runs, `gero.wasm`, loads on the first Run (`app/lab/`).

- The icon is a flask (the 16×16 grid the mockup draws, and its large one), in the icon column under Terminal, and `Lab` in Jelly HD
  is an Application. One window, its body 780×600, titled `Lab` (`Labo`); opening it again brings it to the front. Its editor and output are paper in
  a 2px frame of ink.
- The info line holds the file the editor shows (`fizzbuzz.gr`, or `-` until the programs have come) on the left and
  `gero 0.5.5` on the right. Under it, in the body's 10px padding and 8px gaps: a row, the editor, `Output` with the run's state, and the
  output pane, 168px tall.
- The row: the picker (a button with the program's file, or its name when it is several files (`banks`), and a pixel arrow, 200px wide at least), then Reset and Run, the default
  button. The picker opens a menu drawn as the menu bar's drops: Gero's seven programs, a dashed separator, the five in assembly,
  the open one marked with the 6px square; ↑ ↓ Enter Esc. Picking one shows its text and clears the last run. The Terminal's `gero run <program>` does the same and then runs it, with the program's edit if there is one; the window opens on that program instead of `fizzbuzz`, and a run still going is ended first. Run becomes Stop while the
  program runs, and keeps the focus; Reset puts the program's own text back and clears the output and the state.
- The editor is a `textarea`, the window's 28px VT323, no wrapping, with the 1-bit scroll bars both ways (the Readme's, and a
  box where they meet), labelled `Program`. Spelling, correction and capitals are off. Tab leaves it, so the keyboard can always get out;
  Ctrl+Enter (⌘+Enter) runs from it; Enter on the window itself runs, since the window has the focus when it opens (opened by `gero run`, the focus is on Stop while it runs). An edit lasts while
  the window is open, for each program, whatever page the desktop moves to; nothing is stored.
- The output pane is a `log` that keeps its end in view, its text bottom-aligned while it fits, with the same scroll bars once it
  doesn't. It is not announced as it fills (`aria-live="off"`). The state at the right of `Output` is a polite `status` that is read
  once the run has ended (`halted, 1,076 steps`, `stopped after 10,000,000 steps`, `faulted at $0123`, `build failed`, `gero.wasm stopped`,
  `could not load gero.wasm`, `could not load the programs`); while it loads or runs it is drawn only. Its counts are grouped as the
  page's language groups them (`terminé, 1 076 pas` in French, with a no-break space).
- A build that fails prints its diagnostics in the pane as `gero check` words them: `error: <message> [<code>]`, then
  `  --> <file>:<line>:<column>`. What a program prints and the diagnostics are gero's words, in English on both pages, marked
  `lang="en"`; the Lab's own lines around them are the page's: `output cut to the last 64 KB` on a first line when the start was cut,
  `gero.wasm stopped: <why>` on a last one when it trapped (a trap's message is the browser's, in English, marked `lang="en"` too).
  A run that failed for a reason of the module's own says it in the state line in the module's words, marked `lang="en"` as well.
  The run's state and these lines are kept as data and worded when drawn, so they follow the switch. A fetch that failed is tried
  again by the next Run. The window's own code, if its download fails, leaves one line in it, `could not load the Lab`, and the next
  window to open tries again.
- Differences from the mockup, which is a static frame: the editor opens at its first line, where the mockup shows it scrolled; the
  output pane scrolls, where the mockup clips its overflow; before the programs arrive the picker and the info line say `-` and the
  editor is empty and read-only.

## Sectors

A puzzle on a disk's surface (`mockups/phase-3.html`, `#g-sectors`; the decisions are in `docs/phase-3.md`). A desktop window only: it has
no address and no phone version. Its code is `app/os/game/`, a chunk of the desktop's loaded when the window opens; the engine is
`app/game/` (a Gero program, `sectors.gr`, on gero.wasm and a small device), which loads then too. Nothing is stored: the window
remembers its disk while it is open, and a page load starts at disk 1.

- The icon is the sector grid (see Icons), in the icon column after Contact, and `Sectors` (`Secteurs`) in Jelly HD is an Application.
  One window, titled `Sectors`, its body 504x588 (520 wide outside, like the mockup's, and 642 tall: the mockup draws a screen of
  nine rows and no status, the window holds the device's whole 40 by 14 screen and the status line under it); opening it again brings
  it to the front and the focus to its screen. It is any other window in the menu map: File's Close Window, Special, Window.
- The info line holds the disk and the count, `Disk 3 of 12` and `13 of 35 written` (`Disque 3 sur 12`, `13 écrits sur 35`), `-` on both
  sides until the program has run. The screen is the tube's black in a 2px frame of ink (the Terminal's body), 16px in on each side: 40
  characters of the 28px type across and 14 rows of 28px down (the mockup's rows are 32px: they would not fit a 1280x720 desktop with
  the status and the buttons), each row an element of DOM text, drawn again only when it changed, inverse video as the shell draws it
  (the stroke), the dim tone for a bad sector, both together a block of the dim tone. The program centres the disk on it: the mockup's
  "disk 3" is an 8x5 at the left; ours is 6x4 (its 8x5 is closer to disk 7). The screen is `aria-hidden` inside a group named `Screen`
  (`Écran`), which is a tab stop with the dashed ring and the window's focus when it opens.
- The status under it is a polite `status` two lines tall (a French line of four directions wraps): after each move `Row 1, column 5.
  Free: right, down.` (`Ligne 1, colonne 5. Libres : droite, bas.`, rows and columns from 1), `Free: none.` (`Libres : aucune.`) when stuck,
  `Disk written.` (`Disque écrit.`) when the disk is done, and the same after a picker's or Start over's load; nothing on open. A
  move that says what the last did is said again (the text is set anew each turn). A game that could not load says `could not load
  the game` (`impossible de charger le jeu`); one that stopped says why, plainly (`build failed`, `faulted at $0123`, `the program ended`,
  `the program did not answer`, `gero.wasm stopped`), and Start over opens it again.
- The row: the picker (a button with `Disk 3` and the pixel arrow, 150px wide at least, disabled until the program has run), which
  opens a menu drawn as the menu bar's drops (the 12 disks, the open one marked with the 6px square; ↑ ↓ Enter Esc) and sends the
  program's load command; Undo; and Start over, the default button, which loads the open disk again. A button pressed with the pointer
  hands the keys back to the screen, as does a disk picked from the menu.
- Keys, on the screen: the arrows move, Backspace undoes, Enter and Space act (on a written disk Enter opens the next, and after
  disk 12 disk 1: the user's answer). A press with the pointer or a finger (pointer events: the desktop on a tablet is touch) on a
  character sends its column and row, and the program does the hit test. Tab leaves the screen, Esc closes the window (a menu's Esc
  closes the menu only), and the focus goes back to what opened it.
- The cues (see Sound) play after the key or press that made them and never on open; the audio is made by a click or a key like any.

## Bitmap

The paint app (`mockups/phase-3.html`, `#d-bitmap`; the decisions are in `docs/phase-3.md` §5). A desktop window only: it has no
address, no phone version and no desktop icon; it opens from Jelly HD, where it is an Application. Its code is `app/os/bitmap/`, a chunk of the desktop's loaded when the window opens: the desktop's own chunk carries only its
menu words, its commands' store and its window's sizes. Nothing is stored: the drawing (with its Undo), the tool, the pattern and the
cursor last while the page does, so a window closed and opened again shows them as they were, and a reload starts on paper.

- The drawing is 128 by 96, a bit a pixel, ink or paper: the window's own two, the phosphor its paper and the tube's black its ink. It
  is an SVG (`viewBox="0 0 128 96"`, `shape-rendering="crispEdges"`) holding a path for each row, whose `d` is the row's ink as runs
  (`M x y h n v1 h -n z`), set outside React for the rows a tool touched: the bench in `mockups/phase-3-bench/` chose it, as cheap as a
  canvas and in the DOM as the icons are. No canvas. It stands at 4x (512x384) in a 2px frame of ink; at 3x (384x288) in a window too
  small for 4x (the smallest desktop, 768x520, opens it so); in a resized window at the largest whole scale it holds, never a fraction.
- One window, titled `Bitmap` in both languages; opened again it comes to the front and the focus to its drawing. Its body is the
  mockup's 688x456 (704x510 outside) at 4x and 560x400 at 3x, opened at 4x where zoom's room holds it. The info line holds the tool and
  the pattern on the left (`Fill, Diagonal`, `Remplir, Diagonales`) and on the right the pointer's place over the drawing, or the
  cursor's when the keys last moved it (`x 90, y 30`, from 0); it is the apps' info line, 6px taller than the mockup's. Under it, in the
  body's 10px padding, a column of 120px and, 12px on, the drawing.
- The column: the tools, a radio group named `Tools` (`Outils`) of the window's buttons with their words at the left, 6px apart:
  Pencil, Eraser, Line, Box, Fill (`Crayon`, `Gomme`, `Ligne`, `Cadre`, `Remplir`), the one in use in inverse video. Under a dotted rule
  of the dim ink (10px above it, 12px under), the patterns, a radio group named `Patterns` (`Motifs`) of swatches in two columns, 8px
  apart: Ink, Paper, Checks, Dots, Diagonal, Stripes (`Encre`, `Papier`, `Damier`, `Points`, `Diagonales`, `Rayures`), each named. A
  swatch is 56x32: 16 by 8 of its pattern at 3x in a 2px frame of ink, and for the one in use a second frame 2px off it, as the default
  button has, which turns dashed with the focus. The mockup's swatches are 52px wide, their pattern squeezed into them, and its swatch in
  use is in inverse video as well, a slip of its stylesheet (the tools' rule caught the swatch): ours fill the column, their pattern on
  whole pixels and the right way round.
- The patterns are each a function of the pixel's own place, so a stroke and a fill in one pattern line up: Ink, Paper, Checks
  (`(x + y) % 2 === 0`), Dots (`x` and `y` even), Diagonal (`(x + y) % 4 === 0`), Stripes (`y % 4 === 0`). Ours, from no other paint
  app.
- The tools: Pencil lays the pattern at the pointer and along the line from each sample to the next, so a fast stroke leaves no gap;
  Eraser lays paper 4 by 4 pixels, the point the pixel right of and below its middle; Line (Bresenham's, the same pixels from either end)
  and Box (an outline) follow the pointer from where it went down to where it is let go; Fill fills the paper 4-connected to the point
  with the pattern, and on ink fills nothing. Undo goes back 20 steps (a stroke, a line, a box, a fill or New is one; a step that changed
  nothing is not); New clears, and Undo brings the drawing back, so New asks nothing.
- The pointer: mouse, pen and touch alike (pointer events, `touch-action: none` on the drawing, the pointer captured for a stroke), a
  mouse's other buttons doing nothing; over the drawing it is a crosshair.
- The keys, on the drawing: the arrows move a cursor a pixel (with Shift, 8) as far as the edges; Space or Enter lays a pixel (Pencil,
  or the Eraser's square), sets a line's or a box's first corner and then its second, the shape following the cursor between them, or
  fills; Esc drops a first corner, and with none waiting closes the window; Ctrl+Z (⌘Z) undoes from anywhere in the window (a waiting
  corner it drops; during a stroke of the pointer it does nothing, the stroke not yet being a step). The cursor is
  its pixel drawn inverted, shown while the drawing has the focus and the keys are drawing: a press of the pointer hides it until the next
  key, so the end of a stroke shows no stray pixel. No letter keys: the tools' and the patterns' initials differ between the languages
  (and Crayon and Cadre share theirs), so the radio groups take the arrows instead, round from the last to the first. Tab leaves the
  drawing.
- For a screen reader the drawing is an `application` named `Drawing, 128 by 96` (`Dessin, 128 sur 96`), not an image, from which a
  reader in browse mode would keep the arrows, Space and Enter. Its description is a polite status, visually hidden (the info line is
  drawn only: it follows the pointer). After a key it says where the cursor is and what the drawing holds there, `x 90, y 30, ink`
  (`encre`, and `paper`, `papier`; a shape's preview left out), no more than once in 250 ms as the cursor moves, the last place said at
  the end; `first corner: x 10, y 20` (`premier coin : x 10, y 20`) and `corner dropped` (`coin abandonné`); the tool and the pattern
  when either changes (`Line, Ink`); `the browser did not allow the copy` (`le navigateur n'a pas autorisé la copie`). Nothing on open.
  What a reader can't do is see the picture: the status says a pixel at a time, and nothing describes the whole.
- The menus, while Bitmap is in front: File: New, Save as PNG..., Close Window (`Nouveau`, `Enregistrer en PNG...`); Edit: Undo, dim
  with nothing to undo, and Copy, the picture, never dim (`Annuler`, `Copier`); Special and Window as everywhere. Each gives the keys
  back to the drawing once its menu has closed. While the window's code is still on its way, they are dim.
- Save as PNG... downloads `bitmap.png`, 512x384, a 1-bit PNG with a palette of two, the paper and the ink of the phosphor on screen, of
  the drawing as it stands (a waiting corner's preview is not in it),
  built by hand (`png.ts`: the signature, IHDR at bit depth 1 and colour type 3, PLTE, one IDAT of the rows zlib'd by
  `CompressionStream("deflate")`, IEND, each with its CRC; no canvas), through a link with `download` to a `blob:` address let go 30 s
  later. Copy puts the same PNG on the clipboard (`navigator.clipboard.write`, a `ClipboardItem` of `image/png`, from the item's click);
  where the browser has no way to or refuses, the status says so.
- A window whose code could not be loaded holds one line, `could not load Bitmap` (`impossible de charger Bitmap`), and the next window
  to open tries again.
- No sound of its own: the windows' clicks only.

## Link previews

What a chat or a feed shows when the site's address is shared: one image a page, 1200x630 (the size Open Graph and X's
`summary_large_image` both take), drawn at build by `scripts/og.ts` from `app/core/pages.ts` (`mockups/phase-2.html`, `#og-hundo` and
`#og-home`). The image is text drawn as paths, so it follows the type and colour rules above, with these differences: it is always
the default screen, since a preview has no settings.

- The tube's black, the green phosphor and its dim tone (`#031208`, `#33ff66`, `#1a9c40`, as `app/app.css` has them), VT323 at 48px
  on 1.15 lines, and the glow, `0 0 4px` in the dim tone (the desktop's is `0 0 2px`: a preview is shown small).
- Scanlines baked in at twice the screen's pitch, 2px of black at 28% every 6px, so a preview shown at half size still has them. No
  vignette: it darkens the corners a small preview crops. No rounded corners.
- A title bar 80px tall with the approved cat mark in a 48px slot and `Jellycat Studio`, over a 2px rule. Under it, at 56px
  from the edges: the page's name at 128px, shrunk to fit one line when it is longer than 21 characters; its kind dim under it
  (a project's; a page that is no project has none); its description in up to three lines of 56 characters, broken at spaces and
  after a hyphen before a letter as a browser does, the last cut with `...`. The home page has what the studio makes (the studio
  Readme's second sentence, `STUDIO_MAKES`), in up to two
  lines, and the four folders as framed tabs with their counts, as the phone's home shows them, in place of a kind.
- At the bottom, 40px from the edge and 40px type, dim: the address (`jellycat.fr/projects/hundo`) on the left and `Jelly-OS 1.0`
  on the right.
- Each page has its French image too, under `/og/fr/` (`/og/fr/projects/hundo.png`), which the French page's `og:image` names: its
  name, kind, description and folders in French. Most link fetchers send no French and get the English.
- PNG with a 16-colour palette, under 60 KB each (the largest is about 38 KB): one phosphor and its glow need no more, and the
  text stays sharp. Words come from the data, never from the drawing code, and a character VT323 lacks stops the build.

## Contact

The contact form (`app/os/contact/`): one component, two looks (`data-look`), from `mockups/phase-2.html` (`#d-contact`, `#p-contact`).
Its words are the project's: the notice is `app/core/privacy.ts`'s, the user's approved text, rendered and never reworded; the
rest is below.

- Its words are `app/os/contact/text.ts`'s, in the page's language: `Nom`, `E-mail`, `Message`, `Envoyer`, `À` in French.
- Fields: Name (up to 100), Email (`type="email"`, up to 254) and Message (up to 5,000), all required, each with a visible label, the
  limits from `app/core/contact.ts` (which the function checks again). The browser's own validation comes first.
- A honeypot, `jc_trap`: an input off screen (`left: -10000px`), `tabindex="-1"`, `autocomplete="off"`, its wrapper
  `aria-hidden`. The form sends it as it is (empty from a visitor) with `elapsed`, the milliseconds since it opened.
- The state is a polite `status` that exists from the first render, beside Send on the desktop and under it on the phone:
  `Sending...` (`Envoi en cours...`; Send is `aria-disabled`, a second press does nothing), `Message sent.` (`Message envoyé.`; the
  fields empty), `Could not send the message. Try again.` (`Le message n'a pas pu être envoyé. Réessayez.`; the form went under two
  seconds after it opened; the text stays) and `Could not send the message. Write to max@jellycat.fr.` (`… Écrivez à max@jellycat.fr.`)
  with the address a link, for every other failure: a function that isn't configured, a provider that refused,
  a network that dropped, an answer the form doesn't know. A success needs both the 200 and `{ ok: true }`.
- A field the function refuses (`400 invalid`, with `fields`) gets `aria-invalid`, a mark of its own (a second 1px frame inside
  its border: no other colour exists), and its message under it, linked with `aria-describedby`: `Enter a name.`, `Enter a valid
  email address.`, `Enter a message.` (`Saisissez un nom.`, `Saisissez une adresse e-mail valide.`, `Saisissez un message.`) The focus goes to the first, in the form's order; editing a field takes its mark away.
- The notice sits under the fields in the dim tone, each of its two lines a paragraph with 8px between, the address a link.
  It is a `section` labelled `Privacy notice` (`Confidentialité`). A French page shows `PRIVACY_NOTICE_FR`, the approved French.
- The form needs script (it posts with `fetch`): Send is disabled until the first effect has run, so a native submit never puts a
  message in the address; without script the address is on the page as a link (the phone's rows, the Readme). While a send is on
  its way the fields are read-only.
- Nothing is stored: the fields live in the component, so they stay while the window is open (a move to another address closes
  only Info windows) and go with it.

**Desktop.** A `Contact` icon (a 1-bit envelope, `mail`) under Lab in the icon column and in Jelly HD, and the address
`/contact`, which opens the window over the Readme as a project's address opens its Info window; closing the window the address
names goes back to `/`, a window opened from its icon leaves the address as it is. The window's body is 540x440, its 10px padding
around: `To` and `max@jellycat.fr` (text, not a field), Name, Email and Message on a grid of a 96px label in the dim ink and the control
(34px fields, paper in a 2px frame of ink, Message 128px, 8px apart, a field's message in the control's column; a refused field's second
frame is 1px of paper then 1px of ink inside its own), the notice in a box at most 96px tall that scrolls
with the 1-bit scroll bar (a tab stop, so a keyboard can scroll it), and Send, the default button, at the bottom right with the state
at its left. When the messages or a wrapped state outgrow the window the notice gives way (24px at least), then the form scrolls.
The focus goes to Name when the window opens, which shows the 1px dashed ring a text field always shows (the mockup has none), and
Enter in Name or Email sends (in Message it adds a line).

**Phone.** The `/contact` page: `Contact` as the `h1`, the Email and GitHub rows 14px under it as the home page lists them, then the
form: each label above its field (a 14px step between), fields 44px tall at 20px with a 1px frame and 8px 10px of padding (iOS zooms
into less than 16px), Message six lines (160px), the line `A message from this page goes by email to max@jellycat.fr.` (dim; the
  page's description in either language, `Un message depuis cette page part par e-mail à max@jellycat.fr.`), the
notice, Send the column's width less its shadow (56px tall, 1px frame, the hard 3px shadow in the dim tone, inverse video while pressed)
and the state under it (24px tall at least, so the page doesn't jump). The home page ends with a Contact section: a title bar like a
folder's with the envelope inverted, one card (`Contact`, `Email` or `E-mail`, the line) linking to `/contact`. `/contact` is prerendered, in the
sitemap and has a preview image like every page.

## Mentions légales

What the law asks a site to show about who publishes it and who hosts it, and the contact form's privacy notice with them. The words
are `app/core/legal.ts`'s, from one set of facts:

- Today the publisher is a private individual with no registered business (LCEN art. 1-1 II): the page says so, says the host holds
  the publisher's identity, gives the e-mail, the host's name and address, and the personal data. No address, phone or publication
  director of the publisher's. The day the EI is registered only the facts change (its name with `EI`, the domicile, the
  phone, the RNE and SIREN, the VAT number if any): the page then names the publication director and gives the host's phone, `-`
  as Vercel publishes none.
- The personal data: the privacy notice from `app/core/privacy.ts` (the English approved, its French translated from the same
  constants), which names the controller by name alone, and one line on the browser storage, which names the settings alone (where
  the visitor puts the desktop's icons among them, as the user approved on 1 Dec 2026).
- One notice per language, from the same facts (`legalNotice(locale)`): `Mentions légales` in French, `Legal notice` in English, each
  with its own words alone; a page shows its language's, and nothing on it has a `lang` of its own. The page's name is the page's
  language's everywhere it shows (the cat menu's item, Jelly HD's item, the window's title, the phone's footer link and `h1`, the
  document's title). Drawn as a README is (see Readme): the notice's title an `h2` with its `#`, its headings `h3` with their `##`,
  the marks dim; a heading's lines follow it one under the other, with no blank line between them. The e-mail is a mailto link.
- An address or a phone is on this page alone: the page's description names what it holds ("the publisher, the host and personal
  data", "l'éditeur, l'hébergeur et les données personnelles") and none of it, so neither the meta nor the preview image carries them,
  and nothing every address loads imports the notices (the page's name is `common.ts`'s `legalTitle`): the phone fetches them with the
  page, the desktop with its window and its shell.
- Desktop: the cat menu's `Legal notice` (`Mentions légales` on a French page), under About, and the item of that name in Jelly HD
  (the doc icon, `Text`, after Readme) open the window of that name, a text window that scrolls, the size of a project's Readme (700x520), with the 1-bit scroll bar;
  the text takes the focus and Esc closes it. The address `/legal-notice` opens it over the Readme, as `/contact` opens Contact;
  closing the window the address names goes back to `/`, one opened from the menu or Jelly HD leaves the address as it is.
- Shell: `~/legal-notice.txt` (the same name in both languages), the session's language's notice written as a README (its `#` title,
  `##` headings, a blank line before each); `cat` prints it, `less` pages it, `browse` shows it. `~/contact.txt` is in the session's
  language too: `E-mail` for `Email` in French, GitHub and LinkedIn as they are.
- Phone: the footer's link on every page. The `/legal-notice` page: the page's name in its language as the `h1`, then the notice in
  the shell's double-bordered pane, `~/legal-notice.txt` set in its top border and hidden from screen readers, as a project's page
  shows its README. Prerendered in each language, in the sitemap, with a preview image like every page.

## Languages

The site is in English and French ([i18n-plan.md](i18n-plan.md) has the decisions and the waves that translate it).

- One address per page, its English path, served in the visitor's language: the `jc-lang` cookie, else the browser's first language,
  else English, decided at Vercel's edge (`vercel.json`'s routes) between the English prerender and the French one under `_fr/`. A
  French visitor never sees English first; the canonical is the one address; `<html lang>` and `og:locale` follow the language.
  `/mentions-legales` redirects to `/legal-notice`.
- The switch is in four places and does one thing, `setLocale`: it writes the cookie (a year), and the page draws itself again in the
  other language, on the same address, its windows where they were. The menu bar's language menu and the Control Panel's Language
  row on the desktop; the header's button and the sheet's Language row on the phone; `lang`, `lang en` and `lang fr` in the shell.
  Each language is named in its own words, with its `lang`, wherever the switch shows it.
- **One language per page.** Everything a visitor reads is in the page's language: titles, menus, icon, window and folder names, what
  the shell prints, labels a screen reader reads, alt text, the head, the READMEs. The other language shows in one place, the switch,
  which names each language in its own words. What stays the same in both is a name, not a word: the addresses, the shell's paths,
  commands and arguments, Jelly-OS, Jelly HD, Jellycat Studio, the projects' names. No element has a `lang` of its own but the
  switch's languages and gero's own output in the Lab (its words, in English, marked `lang="en"`).
- Words several surfaces say are `app/i18n/common.ts`'s (Projects, Readme, Lab, Contact, a folder's count, Close, a README that
  didn't load, a project's three window titles, a project's facts' labels); a surface's own words are a `text.ts` beside it, English
  and French with the same keys. A content file has its French beside it: a project's `fr` in `projects.ts`, `studio.fr.md`,
  `readme/fr/<slug>.md`, one legal notice per language. French is required everywhere: the compiler refuses a dictionary, a project or
  a picture without its French, and the tests a README without it. Code outside React takes the language as an argument, with no
  English default; what reads only the file system's names (a listing, Tab's completion) reads `namesAt`, the names being the same in
  both trees.
- VT323 has no narrow no-break space: French numbers group with a no-break space (`app/i18n/format.ts`). `app/i18n/drawn.ts` is the
  set of characters VT323 draws, which the dictionaries, the projects' prose and the French READMEs are held to.
- The checks: `e2e/i18n-words.ts` holds every word the site says in each language (every dictionary, the kinds and folders, the
  projects' prose, the studio's files, the notices, the pages' descriptions, the READMEs); `e2e/i18n-sweep.spec.ts` loads every
  address in both languages on both layouts, and each surface's spec (`e2e/i18n-desktop`, `-shell`, `-phone`, `-projects`, `-legal`)
  walks its windows, dialogs, commands and states, each finding nothing of the other language and no stray `lang`.

## Keyboard and motion

- Everything works with no mouse: each app opens and closes from the keyboard on the desktop, its Terminal, the Lab, Sectors and Bitmap included (the Lab's
  picker, Enter and Ctrl+Enter run; Sectors' screen is played with the arrows, Backspace and Enter; Bitmap's tools and patterns are
  radio groups, and its drawing is drawn with the arrows, Space and Enter), About's credits (its cat, `Credits`, by Enter or Space) and
  type-to-select on the icons and in a folder (see Desktop), and on the phone a project, the viewer and the two sheets do too, Esc
  closing a dialog (`e2e/keyboard.spec.ts`, `e2e/hidden.spec.ts`).
- Every tab stop shows its focus, on keyboard focus only (`:focus-visible`): a 1px dashed ring in the phosphor on the desktop,
  dotted in the shell, dashed on the phone. The shell's input is the exception: its cursor shows any focus, a tap's too, solid when focused and hollow
  when not (`e2e/focus.spec.ts`).
- Under `prefers-reduced-motion` the boot animation doesn't play (on a load or on Restart), the typed login
  doesn't play and the flicker never runs (`e2e/motion.spec.ts`, `e2e/boot.spec.ts`). A key or a click skips the boot at any point.

## Words

- Project facts come from the project's own repository: its README, or its code where the README is stale. Unknown is `-`.
  Placeholders say so (`hello@your-domain (placeholder)`).
- No taglines, jokes, invented numbers or statuses. System messages are plain: "Jelly-OS has shut down."
- The studio's Readme is Max's portfolio, in the first person, from their CV and the projects' repositories. It reads as a person's
  portfolio, not a business: it says what Max builds and has built, and offers nothing (no "I run this studio", no "one-person
  studio", no availability, prices or call to hire), since the site's publisher is a private individual (see Mentions légales). The
  site keeps its name, Jellycat Studio. The site is public, so it gives the first name only (`Max`; the LinkedIn row's address, `linkedin.com/in/maxblanc`, is the profile's own and
  carries the surname, which the user chose to show), names past employers from 2020 on (before that, one line), dates a role by its
  years (no months, no count of years), and leaves out the phone, the address and every employer's city, the birth date, age, family,
  nationality, photo and education. The skills are the CV's, and those the projects' stacks add (Zig, Lua, Hono, SQLite, Bun, Vite). The home page's meta
  description gives the first name alone: `Max's portfolio: web and mobile apps in TypeScript, React and React Native, World of
  Warcraft addons, engines and tools.`
