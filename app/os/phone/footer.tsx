import { Link } from "react-router";
import { LEGAL_PAGE, LEGAL_TITLE } from "../../core/pages";
import { OS_NAME, OS_VERSION } from "../../core/site";
import "./phone.css";

/** The foot of every page: the OS's name and version in the dim tone, and the link to the mentions légales, under a rule. */
export function PhoneFooter() {
  return (
    <footer className="ph-ft">
      <div className="ph-wrap ph-ft-row">
        <p className="text-phosphor-dim">{`${OS_NAME} ${OS_VERSION}`}</p>
        <Link to={LEGAL_PAGE.path} lang="fr" className="ph-lk text-phosphor-dim">
          {LEGAL_TITLE}
        </Link>
      </div>
    </footer>
  );
}
