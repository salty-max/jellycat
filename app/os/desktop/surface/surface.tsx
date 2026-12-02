import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { useSettings, type IconCell } from "../../../core/settings";
import { useLocale } from "../../../i18n/locale";
import { LargeIcon } from "../../icons/icon";
import { LARGE_ICON_GRIDS } from "../../icons/grids";
import { useReportSelection } from "../menubar/selection";
import { desktopText } from "../text";
import { useTypeahead } from "../typeahead";
import type { Size } from "../windows/geometry";
import { useWindows } from "../windows/store";
import { desktopIcons, type DesktopIcon } from "./desktop-icons";
import { cellAt, cellOrigin, dropCell, gridOf, ICON_CELL, layoutFor, readingOrder, stepCell, type Direction } from "./icon-grid";
import "../desktop.css";

type SurfaceProps = {
  /** Called with the icon's id: on a second click, a double click or Enter. Opening is the parent's job. */
  onOpen: (id: string) => void;
  /** The desktop's own icons (`desktop-icons.ts`) by default, named in the page's language. */
  icons?: readonly DesktopIcon[];
  /** The windows, drawn over the surface. */
  children?: ReactNode;
};

/** How far a press must travel before it is a drag rather than a click. */
const DRAG_START = 4;
const SHIFT_ARROWS: Record<string, Direction> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };

/** The icons' places for a layout, in the cell's own CSS: from the desktop's right edge and its top, so no measure is needed to draw them. */
const place = (cell: IconCell) => ({ right: cell.col * ICON_CELL.w, top: cell.row * ICON_CELL.h });

/**
 * The desktop under the windows: the dither, and the icons on their grid (icon-grid.ts), in a column on the right with Trash at the
 * bottom until the visitor moves them. A press and a move drags an icon: a copy of it follows the pointer over the windows, and on release
 * the icon snaps to the cell under it, or to the nearest free one (let go over a window, it stays where it was); the layout is saved
 * with the settings. Shift and the arrows move the
 * focused icon a cell by the keyboard. Letters typed select the icon whose name starts with them (typeahead.ts).
 */
export function DesktopSurface({ onOpen, icons: given, children }: SurfaceProps) {
  const locale = useLocale();
  const icons = given ?? desktopIcons(locale);
  const ids = icons.map((icon) => icon.id);
  const [selected, setSelected] = useState<string | null>(null);
  useReportSelection("desktop", selected, () => setSelected(null));
  // Whether the click that began this click sequence is the one that selected the icon (so its second click opens).
  const selectedByFirstClick = useRef(false);
  const refs = useRef(new Map<string, HTMLDivElement>());
  const surface = useRef<HTMLDivElement>(null);

  // The surface's size, read before the first paint and on every resize, so the icons never show in another layout first.
  const [desk, setDesk] = useState<Size | null>(null);
  useLayoutEffect(() => {
    const element = surface.current;
    if (!element) return;
    const measure = () => {
      const { clientWidth: w, clientHeight: h } = element;
      if (w > 0 && h > 0) setDesk((current) => (current?.w === w && current.h === h ? current : { w, h }));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  // Until it is measured (the first render, replaced before the paint; a test's DOM, which measures nothing), a column tall enough for all.
  const area = desk ?? { w: ICON_CELL.w, h: ICON_CELL.h * icons.length };
  const saved = useSettings((state) => state.icons);
  const grid = gridOf(area);
  const layout = layoutFor(saved, ids, grid);
  const order = readingOrder(ids, layout);
  const byId = new Map(icons.map((icon) => [icon.id, icon]));
  // Every icon stands on the foot of a box as tall as the tallest, so the labels line up across a row.
  const rows = Math.max(...icons.map((icon) => LARGE_ICON_GRIDS[icon.icon].length));

  // The icon being dragged and how far the pointer has moved it; the press that ended a drag makes no click.
  const [drag, setDrag] = useState<{ id: string; dx: number; dy: number } | null>(null);
  const dragged = useRef(false);

  // Tab lands on the selected icon, or on the first the reader meets when none is.
  const tabStop = selected ?? order[0];
  const typeahead = useTypeahead(locale);

  const select = (id: string, focus = false) => {
    setSelected(id);
    if (focus) refs.current.get(id)?.focus();
  };

  const save = (id: string, cell: IconCell) => {
    const current = layout[id];
    if (current.col === cell.col && current.row === cell.row) return;
    useSettings.getState().set("icons", { ...layout, [id]: cell });
  };

  const onKeyDown = (event: KeyboardEvent, id: string) => {
    const index = order.indexOf(id);
    const direction = SHIFT_ARROWS[event.key];
    // Every key goes by the typeahead, so one that isn't a letter ends its run; a letter goes no further.
    const found = typeahead(event, order.map((each) => byId.get(each)!.label), index);
    if (found !== null) {
      if (found >= 0) select(order[found], true);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (!event.repeat) onOpen(id);
    } else if (direction && event.shiftKey) {
      event.preventDefault();
      const cell = stepCell(id, direction, layout, grid);
      if (cell) save(id, cell);
      select(id);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = order[index + (event.key === "ArrowDown" ? 1 : -1)];
      if (next) select(next, true);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      select(order[event.key === "Home" ? 0 : order.length - 1], true);
    }
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>, id: string) => {
    if (event.button !== 0) return;
    dragged.current = false;
    const element = event.currentTarget;
    const { pointerId, clientX: startX, clientY: startY } = event;
    // Held from the press, as a window's title bar is: the moves and the release come here wherever the pointer goes.
    element.setPointerCapture?.(pointerId);
    let moving = false;
    const move = (next: globalThis.PointerEvent) => {
      if (next.pointerId !== pointerId || next.buttons === 0) return;
      const [dx, dy] = [next.clientX - startX, next.clientY - startY];
      if (!moving && Math.hypot(dx, dy) < DRAG_START) return;
      if (!moving) {
        moving = true;
        setSelected(id);
      }
      setDrag({ id, dx, dy });
    };
    const stop = (end: globalThis.PointerEvent) => {
      if (end.pointerId !== pointerId) return;
      element.removeEventListener("pointermove", move);
      element.removeEventListener("pointerup", stop);
      element.removeEventListener("pointercancel", stop);
      element.removeEventListener("lostpointercapture", stop);
      if (!moving) return;
      dragged.current = true;
      setDrag(null);
      if (end.type !== "pointerup") return;
      // Let go over a window, it goes back to its cell: the desktop only takes a drop where it shows, so no icon lands out of sight.
      if (document.elementFromPoint?.(end.clientX, end.clientY)?.closest(".window")) return;
      // Where the icon's middle was let go: its cell, or the nearest free one.
      const origin = cellOrigin(layout[id], area);
      const centre = { x: origin.x + ICON_CELL.w / 2 + end.clientX - startX, y: origin.y + ICON_CELL.h / 2 + end.clientY - startY };
      save(id, dropCell(id, cellAt(centre, area, grid), layout, grid));
    };
    element.addEventListener("pointermove", move);
    element.addEventListener("pointerup", stop);
    element.addEventListener("pointercancel", stop);
    element.addEventListener("lostpointercapture", stop);
  };

  const ghost = drag && byId.get(drag.id);
  return (
    <div
      ref={surface}
      className="relative size-full overflow-hidden dither"
      // The desktop comes in front when its icons or its bare surface are clicked; a window's own clicks are the window's.
      onPointerDown={(event) => !(event.target as Element).closest(".window") && useWindows.getState().toDesk()}
      onClick={(event) => event.target === event.currentTarget && setSelected(null)}
    >
      <div role="listbox" aria-label={desktopText[locale].desktop} aria-orientation="vertical" className="desk-icons" onFocus={() => useWindows.getState().toDesk()}>
        {icons.map((item) => {
          const on = selected === item.id;
          return (
            <div
              key={item.id}
              ref={(node) => {
                if (node) refs.current.set(item.id, node);
                else refs.current.delete(item.id);
              }}
              role="option"
              aria-selected={on}
              tabIndex={item.id === tabStop ? 0 : -1}
              data-selected={on}
              className="desk-icon"
              style={place(layout[item.id])}
              onPointerDown={(event) => onPointerDown(event, item.id)}
              onClick={(event) => {
                // The release that ends a drag is no click.
                if (dragged.current) {
                  dragged.current = false;
                  return;
                }
                // A click selects; a click on the one already selected opens it. A double click is that second click, and
                // a third click, or the second of a double click on an icon the first already opened, does nothing.
                if (event.detail >= 3) return;
                if (event.detail === 2) {
                  if (selectedByFirstClick.current) onOpen(item.id);
                  selectedByFirstClick.current = false;
                  return;
                }
                selectedByFirstClick.current = !on;
                if (on) onOpen(item.id);
                else select(item.id);
              }}
              onKeyDown={(event) => onKeyDown(event, item.id)}
            >
              <LargeIcon name={item.icon} rows={rows} inverted={on} />
              <span>{item.label}</span>
            </div>
          );
        })}
      </div>
      {children}
      {/* The dragged icon's copy, over the windows; the icon itself stays in its cell until it is let go. */}
      {ghost ? (
        <div
          aria-hidden="true"
          className="desk-icon desk-icon-ghost"
          data-selected="true"
          style={{ ...place(layout[ghost.id]), transform: `translate(${drag.dx}px, ${drag.dy}px)` }}
        >
          <LargeIcon name={ghost.icon} rows={rows} inverted />
          <span>{ghost.label}</span>
        </div>
      ) : null}
    </div>
  );
}
