// Named imports: the bundler keeps these three fields of the source JSON and drops the rest of it.
import { foreground, silhouette, viewBox } from "../../branding/source/mark.json";

const SILHOUETTE_ID = "jellycat-mark-silhouette";
const FOREGROUND_ID = "jellycat-mark-foreground";

/** The mark's two paths, once per document (the root layout draws it); every BrandMark points at them with `<use>`. */
export function BrandMarkSprite() {
  return (
    <svg aria-hidden="true" focusable="false" width="0" height="0" style={{ position: "absolute" }}>
      <defs>
        <path id={SILHOUETTE_ID} d={silhouette} />
        <path id={FOREGROUND_ID} d={foreground} fillRule="evenodd" />
      </defs>
    </svg>
  );
}

/** Decorative brand mark; its adjacent label names the studio. Counters stay opaque over the desktop dither. */
export function BrandMark({ size = 32, inverted = false, className }: { size?: number; inverted?: boolean; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      viewBox={viewBox}
      shapeRendering="crispEdges"
      className={className}
      data-brand-mark="jellycat"
      style={{ display: "block", flex: "none" }}
    >
      <use href={`#${SILHOUETTE_ID}`} fill={inverted ? "currentColor" : "var(--phosphor-bg)"} />
      <use href={`#${FOREGROUND_ID}`} fill={inverted ? "var(--phosphor-bg)" : "currentColor"} />
    </svg>
  );
}
