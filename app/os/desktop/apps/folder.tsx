import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { commonText } from "../../../i18n/common";
import { useLocale } from "../../../i18n/locale";
import { LARGE_ICON_GRIDS } from "../../icons/grids";
import { Icon, LargeIcon } from "../../icons/icon";
import { useReportSelection } from "../menubar/selection";
import { useDesktop } from "./context";
import { desktopText } from "../text";
import { byName, folderItems, folderTitle, type FolderId, type FolderItem } from "./folder-model";
import { useFolderViews } from "./folder-view";
import { openTarget } from "./launch";
import { useTypeahead } from "../typeahead";
import "./apps.css";

/**
 * A folder window: the info line (the item count, the view) over its items, by icon or by name. One click selects, a second click or
 * a double click opens, Enter opens the focused one, the arrows move, letters typed select the item whose name starts with them
 * (typeahead.ts). A folder holding more than it shows scrolls. On the window's
 * paper an icon is drawn the other way round from the tube's (`inverted` unless selected, apps.css `.app-icon`).
 */
export function FolderWindow({ windowId, folder }: { windowId: string; folder: FolderId }) {
  const { openProject } = useDesktop();
  const view = useFolderViews((state) => state.views[windowId] ?? "icon");
  const locale = useLocale();
  const t = desktopText[locale];
  const items = useMemo(() => folderItems(folder, locale), [folder, locale]);
  const shown = useMemo(() => (view === "name" ? byName(items, locale) : items), [items, view, locale]);
  // The list's Kind column, in characters (VT323 is monospaced): the longest kind here or the column's name, 11 at least.
  const kindWidth = Math.max(11, t.kind.length, ...items.map((item) => item.kind.length));
  // Every icon in the icon view stands in a box as tall as the folder's tallest, on its foot, so the labels line up across a row.
  const rows = useMemo(() => Math.max(0, ...items.map((item) => LARGE_ICON_GRIDS[item.icon].length)), [items]);
  const [selected, setSelected] = useState<string | null>(null);
  useReportSelection(windowId, selected, () => setSelected(null));
  // Whether the click that began this click sequence is the one that selected the item (so its second click opens).
  const selectedByFirstClick = useRef(false);
  const refs = useRef(new Map<string, HTMLElement>());
  const tabStop = selected ?? shown[0]?.key;
  const typeahead = useTypeahead(locale);
  // The focus goes to the items when the folder opens (the window leaves it there), so the arrows and Enter work at once; only while
  // its own window has it (a deep link opens Projects and an Info window together, and the Info window keeps it).
  useEffect(() => {
    const item = tabStop ? refs.current.get(tabStop) : undefined;
    if (item?.closest('[role="dialog"]')?.contains(document.activeElement)) item.focus({ preventScroll: true });
    // On open only: later, the focus is the user's.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const open = (item: FolderItem) => openTarget(item.target, openProject);
  const select = (key: string, focus = false) => {
    setSelected(key);
    if (focus) refs.current.get(key)?.focus();
  };

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    // Every key goes by the typeahead, so one that isn't a letter ends its run; a letter goes no further.
    const found = typeahead(event, shown.map((item) => item.name), index);
    if (found !== null) {
      if (found >= 0) select(shown[found].key, true);
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      if (!event.repeat) open(shown[index]);
      return;
    }
    const step = event.key === "ArrowDown" || event.key === "ArrowRight" ? 1 : event.key === "ArrowUp" || event.key === "ArrowLeft" ? -1 : 0;
    const target = event.key === "Home" ? 0 : event.key === "End" ? shown.length - 1 : step ? index + step : -1;
    if (target < 0 || target >= shown.length) return;
    event.preventDefault();
    select(shown[target].key, true);
  };

  const props = (item: FolderItem, index: number) => {
    const on = selected === item.key;
    return {
      key: item.key,
      ref: (node: HTMLElement | null) => {
        if (node) refs.current.set(item.key, node);
        else refs.current.delete(item.key);
      },
      role: "option" as const,
      "aria-selected": on,
      "data-selected": on,
      tabIndex: item.key === tabStop ? 0 : -1,
      onKeyDown: (event: KeyboardEvent) => onKeyDown(event, index),
      onClick: (event: React.MouseEvent) => {
        // The surface's rule: a click selects, a click on the one selected opens; a double click is that second click.
        if (event.detail >= 3) return;
        if (event.detail === 2) {
          if (selectedByFirstClick.current) open(item);
          selectedByFirstClick.current = false;
          return;
        }
        selectedByFirstClick.current = !on;
        if (on) open(item);
        else select(item.key);
      },
    };
  };

  return (
    <div className="app-pane" style={{ "--kind": `${kindWidth}ch` } as CSSProperties}>
      <div className="app-info">
        <span>{commonText[locale].items(items.length)}</span>
        <span>{view === "icon" ? t.iconView : t.nameView}</span>
      </div>
      <div className="app-scroll" onClick={(event) => event.target === event.currentTarget && setSelected(null)}>
        {items.length === 0 ? (
          <p className="app-dim m-0">{t.noItems}</p>
        ) : view === "icon" ? (
          <div role="listbox" aria-label={folderTitle(folder, locale)} className="app-grid">
            {shown.map((item, index) => {
              const { key, ...rest } = props(item, index);
              return (
                <div key={key} {...rest} className="app-item">
                  <LargeIcon name={item.icon} scale={4} rows={rows} inverted={selected !== item.key} className="app-icon" />
                  <span>{item.name}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <>
            <div className="app-head" aria-hidden="true">
              <span>{t.name}</span>
              <span>{t.kind}</span>
            </div>
            <div role="listbox" aria-label={folderTitle(folder, locale)}>
              {shown.map((item, index) => {
                const { key, ...rest } = props(item, index);
                return (
                  <div key={key} {...rest} className="app-row">
                    <span>
                      <Icon name={item.icon} inverted={selected !== item.key} className="app-icon" />
                      {item.name}
                    </span>
                    <span>{item.kind}</span>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
