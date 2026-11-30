import { Link } from "react-router";
import { STUDIO_NAME } from "../../core/studio";
import { commonText, LANGUAGE_NAMES } from "../../i18n/common";
import { setLocale, useLocale } from "../../i18n/locale";
import { CatIcon, PanelIcon } from "../icons/icon";
import "./phone.css";

/**
 * The phone's header, on every page: the desktop's menu bar, sticky. The cat and the studio's name are a link home; the language switch
 * names the other language in its own words (app/i18n/locale.ts `setLocale`: the page stays where it is, redrawn in it); the Control
 * Panel's icon is a button (named, since no label stands beside it) that says it opens a dialog and whether it is open.
 */
export function PhoneHeader({ onOpenPanel, panelOpen = false }: { onOpenPanel: (opener: HTMLElement) => void; panelOpen?: boolean }) {
  const locale = useLocale();
  const other = locale === "fr" ? "en" : "fr";
  return (
    <header className="ph-hd">
      <Link to="/" className="ph-brand">
        <CatIcon />
        <span>{STUDIO_NAME}</span>
      </Link>
      <button type="button" className="ph-lang" lang={other} onClick={() => setLocale(other)}>
        {LANGUAGE_NAMES[other]}
      </button>
      <button type="button" className="ph-cpb" aria-label={commonText[locale].controlPanel} aria-haspopup="dialog" aria-expanded={panelOpen} onClick={(event) => onOpenPanel(event.currentTarget)}>
        <PanelIcon />
      </button>
    </header>
  );
}
