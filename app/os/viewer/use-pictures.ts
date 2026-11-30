import { useMemo, useState } from "react";
import { projectBySlug, projectIn, type ScreenshotView } from "../../core/projects";
import { useLocale } from "../../i18n/locale";

/**
 * A project's pictures, their alts in the page's language, and the one shown, `start` at first (read once: to open another picture,
 * mount it anew). `go(±1)` stops at the ends: there the control is dim and does nothing.
 */
export function usePictures(slug: string, start = 0) {
  const locale = useLocale();
  // The same list while the project and the language stay, so what follows it (the decode ahead) doesn't run again.
  const pictures: readonly ScreenshotView[] = useMemo(() => {
    const project = projectBySlug(slug);
    return project ? projectIn(project, locale).screenshots : [];
  }, [slug, locale]);
  const last = pictures.length - 1;
  const [index, setIndex] = useState(() => Math.max(0, Math.min(last, start)));
  return {
    pictures,
    index,
    shot: pictures[index],
    hasPrevious: index > 0,
    hasNext: index < last,
    go: (step: 1 | -1) => setIndex((at) => Math.max(0, Math.min(last, at + step))),
  };
}
