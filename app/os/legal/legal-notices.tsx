import { Fragment } from "react";
import { LEGAL_NOTICES, type LegalNotice } from "../../core/legal";
import type { Span } from "../../core/studio";
import "../readme/readme.css";
import "./legal.css";

/** The path the shell knows the notices by, set in the phone's pane border as a README's is. */
export const LEGAL_PATH = "~/mentions-legales.txt";

function Line({ line, linkClassName }: { line: readonly Span[]; linkClassName?: string }) {
  return (
    <p>
      {line.map((span, index) =>
        typeof span === "string" ? (
          span
        ) : (
          <a key={index} href={span.href} className={linkClassName}>
            {span.text}
          </a>
        ),
      )}
    </p>
  );
}

/**
 * The mentions légales as a README reads (docs/design.md Readme): each notice in its own language (`lang`), its title an `h2` and its
 * headings `h3`, their `#` and `##` drawn dim by the README's CSS; a heading's lines follow it one under the other. Drawn the same in
 * the desktop's window and the phone's pane, which pass the class their links take.
 */
export function LegalNotices({ notices = LEGAL_NOTICES, linkClassName }: { notices?: readonly LegalNotice[]; linkClassName?: string }) {
  return (
    <div className="lg">
      {notices.map((notice) => (
        <div key={notice.lang} lang={notice.lang} className="rd-md">
          <h2>{notice.title}</h2>
          {notice.sections.map((section) => (
            <Fragment key={section.heading}>
              <h3>{section.heading}</h3>
              <div className="lg-lines">
                {section.lines.map((line, index) => (
                  <Line key={index} line={line} linkClassName={linkClassName} />
                ))}
              </div>
            </Fragment>
          ))}
        </div>
      ))}
    </div>
  );
}
