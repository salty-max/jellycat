import { PHOSPHORS, useSettings, type Phosphor } from "../../../core/settings";
import { OS_NAME } from "../../../core/site";
import { commonText, LANGUAGE_NAMES } from "../../../i18n/common";
import { LOCALES, setLocale, useLocale, type Locale } from "../../../i18n/locale";
import { useBitmap, type BitmapCommands } from "../../bitmap/commands";
import { bitmapText } from "../../bitmap/text";
import { useDesktop } from "../apps/context";
import { folderItems, type FolderId, type Target } from "../apps/folder-model";
import { useFolderViews, type FolderView } from "../apps/folder-view";
import { ICON_TARGETS, openControlPanel, openLegal, openTarget } from "../apps/launch";
import { windowTitle } from "../apps/titles";
import { controlsText } from "../../controls/text";
import { setSound } from "../../sound/sound";
import { desktopText } from "../text";
import { selectFront, useWindows } from "../windows/store";
import { canCopy, copySelection, EDIT_APPS, selectAll, selectedText } from "./edit";
import { useSelection, type Selected } from "./selection";

/** One line of a drop-down. A dim item is `disabled`; a checked one is a check or a radio. */
export type Entry =
  | { type: "separator" }
  | { type: "item"; label: string; disabled?: boolean; onSelect: () => void }
  | { type: "check"; label: string; checked: boolean; onToggle: () => void }
  | {
      type: "radio";
      value: string;
      options: readonly { value: string; label: string; /** The label's language, when it isn't the page's: the language menu names each language in its own. */ lang?: string }[];
      disabled?: boolean;
      onChange: (value: string) => void;
    };

export type MenuDef = { id: string; label: string; entries: readonly Entry[] };

const PHOSPHOR_LABELS = { green: "greenPhosphor", amber: "amberPhosphor", white: "whitePhosphor" } as const satisfies Record<Phosphor, string>;
const SEPARATOR: Entry = { type: "separator" };

/** The menus between the cat and the language, in the bar's order; which of them show depends on what is in front (`menuIds`). */
export const MENU_IDS = ["file", "edit", "view", "special", "window"] as const;
export type MenuId = (typeof MENU_IDS)[number];

/**
 * What is in front, as the menus need it: "desktop" (its icons or its surface were clicked last, or no window is open), a folder
 * window as `folder:<id>`, or another window's app. A string, so the bar redraws when it changes and not when a window moves.
 */
export function selectFrontKind(state: ReturnType<typeof useWindows.getState>): string {
  const id = selectFront(state);
  const win = id ? state.windows[id] : undefined;
  if (!win) return "desktop";
  return win.app === "folder" ? `folder:${String(win.props.folder)}` : win.app;
}

const folderOf = (kind: string) => (kind.startsWith("folder:") ? (kind.slice("folder:".length) as FolderId) : null);
// Folders' contents are the same in either language: the English names are read only to count and sort them out.
const holds = (folder: FolderId) => folderItems(folder, "en");

/**
 * The menus the bar shows for what is in front, each only where something in it can act (docs/design.md Desktop has the map): File
 * always; Edit for a window with text to copy, and for Bitmap (Undo, and Copy the picture); View for the desktop (Clean Up) and a
 * folder with something in it; Special always; Window while a window is open.
 */
export function menuIds(kind: string, windowCount: number): MenuId[] {
  const folder = folderOf(kind);
  return MENU_IDS.filter((id) => {
    if (id === "edit") return EDIT_APPS.has(kind) || kind === "bitmap";
    if (id === "view") return kind === "desktop" || (folder !== null && holds(folder).length > 0);
    if (id === "window") return windowCount > 0;
    return true;
  });
}

/** The menus the bar shows now. */
export function useMenuIds(): MenuId[] {
  const kind = useWindows(selectFrontKind);
  const count = useWindows((state) => Object.keys(state.windows).length);
  return menuIds(kind, count);
}

/** What the selected icon or item in front opens, or null when nothing is selected there (or its window is gone). */
export function selectedTarget(selected: Selected | null, windows: ReturnType<typeof useWindows.getState>["windows"], front: string | null): Target | null {
  if (!selected || selected.owner !== (front ?? "desktop")) return null;
  if (selected.owner === "desktop") return ICON_TARGETS[selected.key] ?? null;
  const win = windows[selected.owner];
  if (!win || win.app !== "folder") return null;
  return holds(win.props.folder as FolderId).find((item) => item.key === selected.key)?.target ?? null;
}

/** What the menus ask the bar to do: About and Shut Down open their dialogs, Restart restarts, `later` runs once the menu has closed. */
export type Host = { about: () => void; restart: () => void; shutDown: () => void; later: (run: () => void) => void };

/** The menus as data, read from the stores they act on, for what is in front. */
export function useMenus({ about, restart, shutDown, later }: Host): {
  cat: MenuDef;
  menus: MenuDef[];
} {
  const { openProject } = useDesktop();
  const selected = useSelection((state) => state.selected);
  const windows = useWindows((state) => state.windows);
  const front = useWindows(selectFront);
  const kind = useWindows(selectFrontKind);
  const views = useFolderViews((state) => state.views);
  const setView = useFolderViews((state) => state.setView);
  const settings = useSettings();
  const locale = useLocale();
  const t = desktopText[locale];
  const common = commonText[locale];
  const bitmap = useBitmap();
  const paint = bitmapText[locale];

  const target = selectedTarget(selected, windows, front);
  const folder = folderOf(kind);
  const effects = settings.scanlines || settings.glow || settings.flicker;

  const cat: MenuDef = {
    id: "cat",
    label: OS_NAME,
    entries: [
      { type: "item", label: t.about(OS_NAME), onSelect: about },
      { type: "item", label: common.legalTitle, onSelect: openLegal },
      SEPARATOR,
      { type: "item", label: common.controlPanel, onSelect: openControlPanel },
    ],
  };

  // Bitmap's File and Edit act on its drawing (its window's commands, there once its code is), then hand the keys back to it.
  const drawn = (act: (commands: BitmapCommands) => void) => () => {
    const commands = bitmap.commands;
    if (!commands) return;
    act(commands);
    later(commands.focus);
  };

  // File: Open where something can be selected (the desktop's icons, a folder's items), Get Info where a folder holds projects, New and
  // Save as PNG... in Bitmap, and Close Window in every window.
  const openItem: Entry = { type: "item", label: t.open, disabled: !target, onSelect: () => target && openTarget(target, openProject) };
  const closeItem: Entry = { type: "item", label: t.closeWindow, onSelect: () => front && useWindows.getState().close(front) };
  const file: MenuDef = {
    id: "file",
    label: t.file,
    entries: !front
      ? [openItem]
      : folder
        ? [
            ...(holds(folder).length > 0 ? [openItem] : []),
            ...(holds(folder).some((item) => item.target.type === "project")
              ? [
                  {
                    type: "item",
                    label: t.getInfo,
                    disabled: target?.type !== "project",
                    onSelect: () => target?.type === "project" && openProject(target.slug),
                  } satisfies Entry,
                ]
              : []),
            ...(holds(folder).length > 0 ? [SEPARATOR] : []),
            closeItem,
          ]
        : kind === "bitmap"
          ? [
              { type: "item", label: paint.newDrawing, disabled: !bitmap.commands, onSelect: drawn((commands) => commands.clear()) },
              { type: "item", label: paint.saveAsPng, disabled: !bitmap.commands, onSelect: drawn((commands) => commands.save()) },
              SEPARATOR,
              closeItem,
            ]
          : [closeItem],
  };

  // Edit: Copy what is selected in the window, Select All its text. Read when the menu opens: the press on the bar leaves the selection.
  // In Bitmap: Undo (dim with nothing to undo) and Copy, the picture, never dim once the drawing is there.
  const edit: MenuDef = {
    id: "edit",
    label: t.edit,
    entries: !front
      ? []
      : kind === "bitmap"
        ? [
            { type: "item", label: paint.undo, disabled: !bitmap.commands || !bitmap.canUndo, onSelect: drawn((commands) => commands.undo()) },
            SEPARATOR,
            { type: "item", label: t.copy, disabled: !bitmap.commands, onSelect: drawn((commands) => commands.copy()) },
          ]
        : [
            { type: "item", label: t.copy, disabled: !canCopy() || selectedText(front) === "", onSelect: () => copySelection(front) },
            { type: "item", label: t.selectAll, onSelect: () => later(() => selectAll(front)) },
          ],
  };

  const view: MenuDef = {
    id: "view",
    label: t.view,
    entries: front
      ? [
          {
            type: "radio",
            value: views[front] ?? "icon",
            options: [
              { value: "icon", label: t.byIcon },
              { value: "name", label: t.byName },
            ],
            onChange: (value) => setView(front, value as FolderView),
          },
        ]
      : // The desktop's: the icons back on their default layout, and the saved one forgotten. Dim while there is none.
        [{ type: "item", label: t.cleanUp, disabled: settings.icons === null, onSelect: () => settings.set("icons", null) }],
  };
  const special: MenuDef = {
    id: "special",
    label: t.special,
    entries: [
      {
        type: "radio",
        value: settings.phosphor,
        options: PHOSPHORS.map((value) => ({
          value,
          label: t[PHOSPHOR_LABELS[value]],
        })),
        onChange: (value) => settings.set("phosphor", value as Phosphor),
      },
      SEPARATOR,
      {
        type: "check",
        label: t.crtEffects,
        checked: effects,
        // The mockup's switch: none on turns scanlines and glow on (flicker stays as the Control Panel has it); any on turns all off.
        onToggle: () => {
          const on = !effects;
          settings.set("scanlines", on);
          settings.set("glow", on);
          if (!on) settings.set("flicker", false);
        },
      },
      {
        type: "check",
        label: t.ditherPattern,
        checked: settings.dither,
        onToggle: () => settings.set("dither", !settings.dither),
      },
      { type: "check", label: controlsText[locale].sound, checked: settings.sound, onToggle: () => setSound(!settings.sound) },
      SEPARATOR,
      { type: "item", label: t.restart, onSelect: restart },
      { type: "item", label: t.shutDown, onSelect: shutDown },
    ],
  };

  // Window: the open windows in the order they opened, the one in front checked (none while the desktop is).
  const open = Object.values(windows).sort((a, b) => a.seq - b.seq);
  const windowMenu: MenuDef = {
    id: "window",
    label: t.window,
    entries: [
      {
        type: "radio",
        value: front ?? "",
        options: open.map((win) => ({ value: win.id, label: windowTitle(win, locale) })),
        onChange: (id) => useWindows.getState().focus(id),
      },
    ],
  };

  // The language menu, at the bar's right: the two languages, each named in its own words. Picking one is the switch.
  const language: MenuDef = {
    id: "language",
    label: locale.toUpperCase(),
    entries: [
      {
        type: "radio",
        value: locale,
        options: LOCALES.map((name) => ({ value: name, label: LANGUAGE_NAMES[name], lang: name })),
        onChange: (value) => setLocale(value as Locale),
      },
    ],
  };

  const all: Record<MenuId, MenuDef> = { file, edit, view, special, window: windowMenu };
  return { cat, menus: [...menuIds(kind, open.length).map((id) => all[id]), language] };
}
