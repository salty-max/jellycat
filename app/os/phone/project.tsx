import { Link, useNavigate } from "react-router";
import { PROJECTS, projectIn, readmePath, type Project } from "../../core/projects";
import type { Block } from "../../core/readme";
import { commonText, folderName } from "../../i18n/common";
import { useLocale } from "../../i18n/locale";
import { useText } from "../../i18n/text";
import { Glyph } from "../icons/icon";
import { ReadmeBlocks } from "../readme/readme-blocks";
import { Address } from "./address";
import { PhonePictures } from "./pictures";
import { phoneText } from "./text";
import "./phone.css";

function Neighbour({ project, side }: { project: Project | undefined; side: "previous" | "next" }) {
  const t = useText(phoneText);
  if (!project) return <span />;
  const next = side === "next";
  return (
    <Link to={`/projects/${project.slug}`} rel={next ? "next" : "prev"} className={next ? "ph-nx" : "ph-pv"}>
      <span className="ph-lb text-phosphor-dim">
        {!next && <Glyph name="prev" />}
        {next ? t.next : t.previous}
        {next && <Glyph name="next" />}
      </span>
      <span>{project.name}</span>
    </Link>
  );
}

/**
 * A project's page: a link back to its folder on the home page, the name as the `h1`, the kind (dim) and the description, the facts
 * (Stack, Link and Source; an unknown one is `-`), the screenshots, the README in the shell's double-bordered pane with its path set
 * in the border, and the neighbouring projects. `blocks` is the route loader's README, or null when its chunk could not be loaded.
 * Its words, the kind and the description are in the page's language.
 */
export function PhoneProject({ project, blocks, onOpenPicture }: { project: Project; blocks: readonly Block[] | null; onOpenPicture: (index: number, opener: HTMLElement) => void }) {
  const navigate = useNavigate();
  const locale = useLocale();
  const t = phoneText[locale];
  const common = commonText[locale];
  const view = projectIn(project, locale);
  const at = PROJECTS.findIndex((each) => each.slug === project.slug);
  return (
    <article aria-labelledby="ph-title" className="ph-wrap ph-pj">
      <Link to={{ pathname: "/", hash: `#${project.folder}` }} className="ph-back">
        <Glyph name="prev" scale={2} />
        {folderName(project.folder, locale)}
      </Link>
      <h1 id="ph-title" className="ph-h1">
        {project.name}
      </h1>
      <p className="text-phosphor-dim">{view.kind}</p>
      <p>{view.description}</p>
      <dl className="ph-kv ph-facts">
        <dt className="text-phosphor-dim">{common.stack}</dt>
        <dd>{project.stack}</dd>
        <dt className="text-phosphor-dim">{common.link}</dt>
        <dd>
          <Address href={project.link} />
        </dd>
        <dt className="text-phosphor-dim">{common.source}</dt>
        <dd>
          <Address href={project.source} />
        </dd>
      </dl>
      <PhonePictures project={project} onOpenPicture={onOpenPicture} />
      <section aria-label="README" className="ph-pane">
        <span aria-hidden="true" className="ph-pt">
          {readmePath(project)}
        </span>
        {blocks ? <ReadmeBlocks blocks={blocks} onOpenProject={(slug) => void navigate(`/projects/${slug}`)} linkClassName="ph-lk" /> : <p>{t.readmeFailed}</p>}
      </section>
      <nav aria-label={t.projects} className="ph-pn">
        <Neighbour project={PROJECTS[at - 1]} side="previous" />
        <Neighbour project={PROJECTS[at + 1]} side="next" />
      </nav>
    </article>
  );
}
