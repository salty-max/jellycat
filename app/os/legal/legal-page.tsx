import { commonText } from "../../i18n/common";
import { useText } from "../../i18n/text";
import { LEGAL_PATH, LegalNoticeText } from "./legal-notice";

/**
 * The /legal-notice page on a phone: its name in the page's language as the `h1`, then the notice in the shell's double-bordered pane,
 * the file's path set in the border, as a project's page shows its README.
 */
export function PhoneLegal() {
  const common = useText(commonText);
  return (
    <article aria-labelledby="ph-legal" className="ph-wrap">
      <h1 id="ph-legal" className="ph-h1">
        {common.legalTitle}
      </h1>
      <div className="ph-pane">
        <span aria-hidden="true" className="ph-pt">
          {LEGAL_PATH}
        </span>
        <LegalNoticeText linkClassName="ph-lk" />
      </div>
    </article>
  );
}
