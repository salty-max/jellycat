import { Link } from "react-router";
import { projectIn, type Project } from "../../core/projects";
import { commonText } from "../../i18n/common";
import { useLocale } from "../../i18n/locale";
import { Glyph } from "../icons/icon";
import "./phone.css";

/**
 * A project's card on the home page, a window's frame: the name with a pixel arrow, the kind (dim), the description and the number of
 * pictures (dim), in the page's language. The name is the one link and its hit area is the whole card; the description is text outside it.
 */
export function PhoneCard({ project }: { project: Project }) {
  const locale = useLocale();
  const view = projectIn(project, locale);
  const pictures = view.screenshots.length;
  return (
    <li className="ph-card">
      <h3>
        <Link to={`/projects/${view.slug}`}>{view.name}</Link>
        <Glyph name="next" scale={2} />
      </h3>
      <p className="text-phosphor-dim">{view.kind}</p>
      <p>{view.description}</p>
      {pictures > 0 && <p className="text-phosphor-dim">{commonText[locale].pictures(pictures)}</p>}
    </li>
  );
}
