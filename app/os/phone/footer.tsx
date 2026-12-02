import { Link } from "react-router";
import { LEGAL_PAGE } from "../../core/pages";
import { OS_NAME, OS_VERSION } from "../../core/site";
import { commonText } from "../../i18n/common";
import { useText } from "../../i18n/text";
import "./phone.css";

/**
 * The foot of every page: the OS's name and version in the dim tone, and the link to the legal notice, named in the page's language,
 * under a rule. The name is a button (unmarked: a hidden thing) that opens the About sheet, in inverse video while it is open.
 */
export function PhoneFooter({ onOpenAbout, aboutOpen = false }: { onOpenAbout?: (opener: HTMLElement) => void; aboutOpen?: boolean }) {
  const common = useText(commonText);
  const name = `${OS_NAME} ${OS_VERSION}`;
  return (
    <footer className="ph-ft">
      <div className="ph-wrap ph-ft-row">
        {onOpenAbout ? (
          <button type="button" className="ph-about" aria-haspopup="dialog" aria-expanded={aboutOpen} onClick={(event) => onOpenAbout(event.currentTarget)}>
            {name}
          </button>
        ) : (
          <p className="text-phosphor-dim">{name}</p>
        )}
        <Link to={LEGAL_PAGE.path} className="ph-lk text-phosphor-dim">
          {common.legalTitle}
        </Link>
      </div>
    </footer>
  );
}
