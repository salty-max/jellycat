import { Link } from "react-router";
import { LEGAL_PAGE } from "../../core/pages";
import { OS_NAME, OS_VERSION } from "../../core/site";
import { commonText } from "../../i18n/common";
import { useText } from "../../i18n/text";
import "./phone.css";

/**
 * The foot of every page: the OS's name and version in the dim tone, and the link to the legal notice, named in the page's language,
 * under a rule.
 */
export function PhoneFooter() {
  const common = useText(commonText);
  return (
    <footer className="ph-ft">
      <div className="ph-wrap ph-ft-row">
        <p className="text-phosphor-dim">{`${OS_NAME} ${OS_VERSION}`}</p>
        <Link to={LEGAL_PAGE.path} className="ph-lk text-phosphor-dim">
          {common.legalTitle}
        </Link>
      </div>
    </footer>
  );
}
