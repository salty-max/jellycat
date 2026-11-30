import { PHOSPHORS, useSettings, type Phosphor } from "../../../core/settings";
import { OS_NAME } from "../../../core/site";
import { commonText, LANGUAGE_NAMES } from "../../../i18n/common";
import { LOCALES, setLocale, useLocale, type Locale } from "../../../i18n/locale";
import { useDesktop } from "../apps/context";
import { folderItems, type FolderId, type Target } from "../apps/folder-model";
import { useFolderViews, type FolderView } from "../apps/folder-view";
import { ICON_TARGETS, openControlPanel, openLegal, openTarget } from "../apps/launch";
import { windowTitle } from "../apps/titles";
import { controlsText } from "../../controls/text";
import { setSound } from "../../sound/sound";
import { desktopText } from "../text";
import { selectActive, useWindows } from "../windows/store";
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

/** What the selected icon or item opens, or null when nothing is selected (or its window is gone). */
export function selectedTarget(selected: Selected | null, windows: ReturnType<typeof useWindows.getState>["windows"]): Target | null {
  if (!selected) return null;
  if (selected.owner === "desktop") return ICON_TARGETS[selected.key] ?? null;
  const win = windows[selected.owner];
  if (!win || win.app !== "folder") return null;
  // An item's target is the same in either language: the English names are read only to find it by its key.
  return folderItems(win.props.folder as FolderId, "en").find((item) => item.key === selected.key)?.target ?? null;
}

export type Host = { about: () => void; restart: () => void; shutDown: () => void };

/** The menus as data, read from the stores they act on. */
export function useMenus({ about, restart, shutDown }: Host): {
  cat: MenuDef;
  menus: MenuDef[];
} {
  const { openProject } = useDesktop();
  const selected = useSelection((state) => state.selected);
  const windows = useWindows((state) => state.windows);
  const active = useWindows(selectActive);
  const views = useFolderViews((state) => state.views);
  const setView = useFolderViews((state) => state.setView);
  const settings = useSettings();
  const locale = useLocale();
  const t = desktopText[locale];
  const common = commonText[locale];

  const target = selectedTarget(selected, windows);
  const front = active ? windows[active] : undefined;
  const folderFront = front?.app === "folder" ? front : undefined;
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

  const file: MenuDef = {
    id: "file",
    label: t.file,
    entries: [
      {
        type: "item",
        label: t.open,
        disabled: !target,
        onSelect: () => target && openTarget(target, openProject),
      },
      {
        type: "item",
        label: t.getInfo,
        disabled: target?.type !== "project",
        onSelect: () => target?.type === "project" && openProject(target.slug),
      },
      SEPARATOR,
      {
        type: "item",
        label: t.closeWindow,
        disabled: !active,
        onSelect: () => active && useWindows.getState().close(active),
      },
    ],
  };

  const edit: MenuDef = {
    id: "edit",
    label: t.edit,
    entries: [
      { type: "item", label: t.undo, disabled: true, onSelect: () => {} },
      SEPARATOR,
      { type: "item", label: t.cut, disabled: true, onSelect: () => {} },
      { type: "item", label: t.copy, disabled: true, onSelect: () => {} },
      { type: "item", label: t.paste, disabled: true, onSelect: () => {} },
    ],
  };

  const view: MenuDef = {
    id: "view",
    label: t.view,
    entries: [
      {
        type: "radio",
        value: folderFront ? (views[folderFront.id] ?? "icon") : "",
        disabled: !folderFront,
        options: [
          { value: "icon", label: t.byIcon },
          { value: "name", label: t.byName },
        ],
        onChange: (value) => folderFront && setView(folderFront.id, value as FolderView),
      },
    ],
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

  const open = Object.values(windows).sort((a, b) => a.seq - b.seq);
  const windowMenu: MenuDef = {
    id: "window",
    label: t.window,
    entries: open.length
      ? [
          {
            type: "radio",
            value: active ?? "",
            options: open.map((win) => ({ value: win.id, label: windowTitle(win, locale) })),
            onChange: (id) => useWindows.getState().focus(id),
          },
        ]
      : [
          {
            type: "item",
            label: t.noWindows,
            disabled: true,
            onSelect: () => {},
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

  return { cat, menus: [file, edit, view, special, windowMenu, language] };
}
