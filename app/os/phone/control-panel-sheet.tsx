import { useId } from "react";
import { commonText } from "../../i18n/common";
import { useLocale } from "../../i18n/locale";
import { EffectsSetting, LanguageSetting, PhosphorSetting, SoundSetting } from "../controls/settings-controls";
import { Glyph } from "../icons/icon";
import { Dialog } from "./dialog";
import { phoneText } from "./text";

/**
 * The Control Panel on a phone: a modal dialog showing a window docked at the bottom, its title bar in inverse video with a close box,
 * and the desktop's Phosphor, Effects, Sound and Language settings in 44px rows (a phone has no desktop to dither). The page behind is dimmed by a 1-bit
 * dither; a tap on it, Esc, Android's back gesture and the close box call `onClose`, which unmounts it. The choices are the settings
 * store's, so they hold on both layouts. `returnFocus` is the header's button, which takes the focus back. It opens and goes at once, as a window does.
 * Its title and its close box are in the page's language.
 */
export function ControlPanelSheet({ onClose, returnFocus }: { onClose: () => void; returnFocus?: HTMLElement | null }) {
  const titleId = useId();
  const locale = useLocale();
  return (
    <Dialog onClose={onClose} labelledBy={titleId} initialFocus='[role="radio"][aria-checked="true"]' returnFocus={returnFocus} dismissOnBackdrop className="dlg-sheet">
      <div className="dlg-window">
        <div className="dlg-tb inverse">
          <h2 id={titleId}>{commonText[locale].controlPanel}</h2>
          <button type="button" className="dlg-x" aria-label={phoneText[locale].close} onClick={onClose}>
            <span>
              <Glyph name="x" scale={2} />
            </span>
          </button>
        </div>
        <div className="dlg-cp">
          <PhosphorSetting />
          <EffectsSetting />
          <SoundSetting />
          <LanguageSetting />
        </div>
      </div>
    </Dialog>
  );
}
