import { LEGAL_TITLE } from "../../core/pages";
import { LEGAL_PATH, LegalNotices } from "./legal-notices";

/**
 * The /mentions-legales page on a phone: the name as the `h1`, then the notices in the shell's double-bordered pane, the file's path
 * set in the border, as a project's page shows its README.
 */
export function PhoneLegal() {
  return (
    <article aria-labelledby="ph-legal" className="ph-wrap">
      <h1 id="ph-legal" lang="fr" className="ph-h1">
        {LEGAL_TITLE}
      </h1>
      <div className="ph-pane">
        <span aria-hidden="true" className="ph-pt">
          {LEGAL_PATH}
        </span>
        <LegalNotices linkClassName="ph-lk" />
      </div>
    </article>
  );
}
