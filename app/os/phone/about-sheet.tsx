import { Fragment, useId } from "react";
import { BUILD, creditName } from "../../core/build";
import { OS_NAME, OS_VERSION } from "../../core/site";
import { STUDIO_NAME } from "../../core/studio";
import { commonText } from "../../i18n/common";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/locale";
import { Glyph } from "../icons/icon";
import { Dialog } from "./dialog";
import { phoneText } from "./text";

/**
 * The phone's About, from the footer's `Jelly-OS 1.0`: a sheet drawn as the Control Panel's (a window docked at the bottom, its title
 * bar in inverse video with a close box, the page dithered behind). The OS's name and version as its title, then the studio, the
 * build (its commit and its time in `date`'s format, as `uname -v` says them) and what the browser runs, each with its version and
 * licence (app/core/build.ts). A tap on the page behind, Esc, Android's back gesture and the close box close it, and the focus goes back
 * to the footer's button.
 */
export function AboutSheet({ onClose, returnFocus }: { onClose: () => void; returnFocus?: HTMLElement | null }) {
  const titleId = useId();
  const locale = useLocale();
  const t = phoneText[locale];
  const common = commonText[locale];
  const { commit, time, credits } = BUILD;
  return (
    <Dialog onClose={onClose} labelledBy={titleId} returnFocus={returnFocus} dismissOnBackdrop className="dlg-sheet">
      <div className="dlg-window">
        <div className="dlg-tb inverse">
          <h2 id={titleId}>{`${OS_NAME} ${OS_VERSION}`}</h2>
          <button type="button" className="dlg-x" aria-label={common.close} onClick={onClose}>
            <span>
              <Glyph name="x" scale={2} />
            </span>
          </button>
        </div>
        <div className="dlg-about">
          <p>{STUDIO_NAME}</p>
          <dl className="dlg-build">
            <dt>{t.commit}</dt>
            <dd>{commit}</dd>
            <dt>{t.date}</dt>
            <dd>{time ? formatDate(new Date(time), locale) : "-"}</dd>
          </dl>
          <p className="dlg-built">{common.builtWith}</p>
          <dl className="dlg-credits">
            {credits.map((credit) => (
              <Fragment key={credit.name}>
                <dt>{creditName(credit)}</dt>
                <dd>{credit.licence}</dd>
              </Fragment>
            ))}
          </dl>
        </div>
      </div>
    </Dialog>
  );
}
