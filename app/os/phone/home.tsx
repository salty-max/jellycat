import { Link, useNavigate } from "react-router";
import { FOLDERS, PROJECTS } from "../../core/projects";
import { STUDIO_NAME } from "../../core/studio";
import { studioRest } from "../../core/studio-readme";
import { commonText, folderName } from "../../i18n/common";
import { useLocale } from "../../i18n/locale";
import { FOLDER_ICONS } from "../icons/names";
import { Glyph, Icon } from "../icons/icon";
import { PhoneCard } from "./card";
import { ContactRows } from "./contact-rows";
import { homeSections, type HomeCard } from "./home-sections";
import { ReadmeBlocks } from "../readme/readme-blocks";
import { phoneText, studioLead } from "./text";
import "./phone.css";

/** A card of a section below the folders, a project's card's frame: an https address opens in a new tab, a page of the site in place. */
function SectionCard({ card }: { card: HomeCard }) {
  return (
    <li className="ph-card">
      <h3>
        {card.href.startsWith("https://") ? (
          <a href={card.href} target="_blank" rel="noopener">
            {card.name}
          </a>
        ) : (
          <Link to={card.href}>{card.name}</Link>
        )}
        <Glyph name="next" scale={2} />
      </h3>
      <p className="text-phosphor-dim">{card.kind}</p>
      <p>{card.description}</p>
    </li>
  );
}

/**
 * The home page: the studio's name, the studio Readme's lead and its contact (`contact.txt`'s rows), the folders and the Readme as tabs
 * that jump to each, each folder with its title bar (sticky under the header) and its projects as cards, in the data's order, then the
 * rest of the studio's Readme under a title bar of its own, drawn as a project's README is, and the sections below (`home-sections.ts`),
 * drawn as the folders are. Everything is in the page's language: the folders' names, the projects' prose, the Readme.
 */
export function PhoneHome() {
  const navigate = useNavigate();
  const locale = useLocale();
  const t = phoneText[locale];
  const common = commonText[locale];
  return (
    <div className="ph-wrap">
      <section aria-labelledby="ph-studio">
        <h1 id="ph-studio" className="ph-h1">
          {STUDIO_NAME}
        </h1>
        <p>{studioLead(locale)}</p>
        <ContactRows />
      </section>
      <nav aria-label={t.onThisPage} className="ph-tabs">
        {FOLDERS.map((folder) => (
          <Link key={folder} to={{ hash: `#${folder}` }}>
            {folderName(folder, locale)} <span className="text-phosphor-dim">{PROJECTS.filter((project) => project.folder === folder).length}</span>
          </Link>
        ))}
        <Link to={{ hash: "#readme" }}>{common.readme}</Link>
      </nav>
      {FOLDERS.map((folder) => {
        const projects = PROJECTS.filter((project) => project.folder === folder);
        return (
          <section key={folder} id={folder} aria-labelledby={`${folder}-title`} className="ph-fold">
            <h2 id={`${folder}-title`} className="ph-fh inverse">
              <Icon name={FOLDER_ICONS[folder]} inverted />
              <span>{folderName(folder, locale)}</span>
              <span className="ph-fh-n">{common.items(projects.length)}</span>
            </h2>
            <ul className="ph-cards">
              {projects.map((project) => (
                <PhoneCard key={project.slug} project={project} />
              ))}
            </ul>
          </section>
        );
      })}
      <section id="readme" aria-labelledby="readme-title" className="ph-fold">
        <h2 id="readme-title" className="ph-fh inverse">
          <Icon name="doc" inverted />
          <span>{common.readme}</span>
        </h2>
        <div className="ph-readme">
          <ReadmeBlocks blocks={studioRest(locale)} onOpenProject={(slug) => void navigate(`/projects/${slug}`)} linkClassName="ph-lk" />
        </div>
      </section>
      {homeSections(locale).map((section) => (
        <section key={section.id} aria-labelledby={`${section.id}-title`} className="ph-fold">
          <h2 id={`${section.id}-title`} className="ph-fh inverse">
            <Icon name={section.icon} inverted />
            <span>{section.title}</span>
          </h2>
          <ul className="ph-cards">
            {section.cards.map((card) => (
              <SectionCard key={card.href} card={card} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
