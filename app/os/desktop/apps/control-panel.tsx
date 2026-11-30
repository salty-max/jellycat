import { useId, useLayoutEffect, useRef } from "react";
import { useLocale } from "../../../i18n/locale";
import { useText } from "../../../i18n/text";
import { EffectsSetting, LanguageSetting, PhosphorSetting, SettingToggle, SoundSetting } from "../../controls/settings-controls";
import { desktopText } from "../text";
import { CHROME, ICON_COLUMN } from "../windows/geometry";
import { useWindows } from "../windows/store";
import "./apps.css";

// The window's frame around its body (geometry.ts `CHROME`) and the body's 10px padding on each side; the margin a window keeps from
// the desktop's edges and the icon column.
const FRAME_W = CHROME.w + 20;
const FRAME_H = CHROME.h + 20;
const MARGIN = 8;

/**
 * The Control Panel: the phosphor (radios), the effects (checkboxes), the sound and the language both layouts share, and the desktop's
 * own dither pattern. The window opens 560 wide and grows as wide as its longest row where a language's words run longer (the French
 * Effects row), within the room the desktop leaves beside the icon column; where that isn't enough the row wraps and the window grows
 * taller instead, so the Language row stays in view. It measures when it opens, when the language changes and when it unfolds, and
 * never shrinks what the visitor made larger.
 */
export function ControlPanel({ windowId }: { windowId: string }) {
  const desktopId = useId();
  const t = useText(desktopText);
  const locale = useLocale();
  const collapsed = useWindows((state) => state.windows[windowId]?.collapsed ?? false);
  const grid = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = grid.current;
    const { windows, desk, resizeTo, moveTo } = useWindows.getState();
    const win = windows[windowId];
    if (!element || !win || collapsed) return;
    // Each row on one line, read and put back before the frame is painted: the options' right edges, rounded up (a width a fraction
    // short of the row's would wrap it).
    element.dataset.measuring = "";
    const left = element.getBoundingClientRect().left;
    const edges = Array.from(element.querySelectorAll(".ctl-opt"), (option) => option.getBoundingClientRect().right - left);
    const wide = Math.ceil(Math.max(element.scrollWidth, ...edges)) + 1 + FRAME_W;
    delete element.dataset.measuring;
    const right = desk.w - ICON_COLUMN - MARGIN;
    const w = Math.max(win.w, Math.min(wide, right - MARGIN));
    // As tall as the rows are at that width, wrapped where they must be.
    element.style.width = `${w - FRAME_W}px`;
    const tall = element.scrollHeight + FRAME_H;
    element.style.width = "";
    const h = Math.max(win.h, Math.min(tall, desk.h - 2 * MARGIN));
    if (w === win.w && h === win.h) return;
    resizeTo(windowId, w, h);
    const x = win.x + w > right ? Math.max(MARGIN, right - w) : win.x;
    const y = win.y + h > desk.h - MARGIN ? Math.max(0, desk.h - h - MARGIN) : win.y;
    if (x !== win.x || y !== win.y) moveTo(windowId, x, y);
  }, [windowId, locale, collapsed]);

  return (
    <div ref={grid} className="app-cp">
      <PhosphorSetting />
      <EffectsSetting />
      <span id={desktopId} className="ctl-label">
        {t.desktop}
      </span>
      <div role="group" aria-labelledby={desktopId} className="ctl-opts">
        <SettingToggle setting="dither" label={t.ditherPattern} />
      </div>
      <SoundSetting />
      <LanguageSetting />
    </div>
  );
}
