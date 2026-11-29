import { Component, Suspense, use, useLayoutEffect, type MouseEvent, type ReactNode } from "react";
import { readmePath } from "../../core/fs";
import { projectBySlug } from "../../core/projects";
import { loadReadme, type Block } from "../../core/readme";
import type { Line, Segment } from "../../core/shell";
import { plainClick } from "../readme/click";
import { ReadmeBlocks } from "../readme/readme-blocks";
import { useShell } from "./context";

// A name in the output keeps the prompt's focus: pressing it must not take the focus from the input.
const keepFocus = (event: MouseEvent) => event.preventDefault();

const host = (url: string) => url.replace(/^https?:\/\//, "");

export function CommandButton({ command, children }: { command: string; children: ReactNode }) {
  const { run } = useShell();
  return (
    <button type="button" className="sh-lk" onMouseDown={keepFocus} onClick={() => run(command)}>
      {children}
    </button>
  );
}

function ProjectLink({ slug, children }: { slug: string; children: ReactNode }) {
  const { run } = useShell();
  return (
    <a
      href={`/projects/${slug}`}
      className="sh-lk"
      onMouseDown={keepFocus}
      onClick={(event) => {
        if (!plainClick(event)) return;
        event.preventDefault();
        run(`open ${slug}`);
      }}
    >
      {children}
    </a>
  );
}

function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  const site = href.startsWith("https://");
  return (
    <a href={href} className="sh-lk" {...(site ? { target: "_blank", rel: "noopener" } : {})}>
      {children}
    </a>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="sh-kr">
      <span className="text-phosphor-dim">{label}</span>
      <span>{children}</span>
    </div>
  );
}

const Blank = () => <div>{" "}</div>;

/** The project's card: one line per entry, with the project's own links and the README's path, which pages it. */
function Card({ slug }: { slug: string }) {
  const project = projectBySlug(slug);
  if (!project) return null;
  const pictures = project.screenshots.length;
  const address = (url: string) => (url === "-" ? "-" : <ExternalLink href={url}>{host(url)}</ExternalLink>);
  return (
    <>
      <div>{project.name}</div>
      <div className="text-phosphor-dim">{project.kind}</div>
      <Blank />
      <div>{project.description}</div>
      <Blank />
      <Row label="Stack">{project.stack}</Row>
      <Row label="Link">{address(project.link)}</Row>
      <Row label="Source">{address(project.source)}</Row>
      {pictures > 0 && (
        <Row label="Screenshots">
          <CommandButton command={`view ${slug}`}>{`${pictures} picture${pictures === 1 ? "" : "s"}`}</CommandButton>
        </Row>
      )}
      <Row label="README">
        <CommandButton command={`less ${readmePath(project)}`}>{readmePath(project)}</CommandButton>
      </Row>
    </>
  );
}

/** Text in the README subset: a link to a project runs `open <slug>`, as a pressed name does; the links keep the prompt's focus. */
function Blocks({ blocks }: { blocks: readonly Block[] }) {
  const { run } = useShell();
  return <ReadmeBlocks blocks={blocks} onOpenProject={(target) => run(`open ${target}`)} linkClassName="sh-lk" onLinkMouseDown={keepFocus} />;
}

function ReadmeLoaded({ slug }: { slug: string }) {
  const { settled } = useShell();
  const loading = loadReadme(slug);
  const blocks = loading ? use(loading) : undefined;
  useLayoutEffect(settled, [settled]);
  return blocks ? <Blocks blocks={blocks} /> : <div>-</div>;
}

class Failed extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? <div>README: could not be loaded</div> : this.props.children;
  }
}

/** A project's README: the chunk, which suspends until it arrives. */
export function Readme({ slug }: { slug: string }) {
  return (
    <Failed>
      <Suspense fallback={null}>
        <ReadmeLoaded slug={slug} />
      </Suspense>
    </Failed>
  );
}

function SegmentView({ segment }: { segment: Segment }) {
  switch (segment.kind) {
    case "text":
      return segment.text;
    case "dim":
      return <span className="text-phosphor-dim">{segment.text}</span>;
    case "command":
      return <CommandButton command={segment.command}>{segment.text}</CommandButton>;
    case "project":
      return <ProjectLink slug={segment.slug}>{segment.text}</ProjectLink>;
    case "link":
      return <ExternalLink href={segment.href}>{segment.text}</ExternalLink>;
    case "card":
      return <Card slug={segment.slug} />;
    case "readme":
      return <Readme slug={segment.slug} />;
    case "blocks":
      return <Blocks blocks={segment.blocks} />;
  }
}

/** One line of output; the project's card and a README (or a README's blocks) stand alone, and fill their own lines. */
export function LineView({ line }: { line: Line }) {
  if (line.length === 1 && (line[0].kind === "card" || line[0].kind === "readme" || line[0].kind === "blocks")) return <SegmentView segment={line[0]} />;
  return (
    <div>
      {line.length === 0
        ? " "
        : line.map((segment, index) => <SegmentView key={index} segment={segment} />)}
    </div>
  );
}
