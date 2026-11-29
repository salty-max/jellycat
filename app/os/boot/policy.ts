// Whether a page load plays the boot (docs/boot-plan.md, When): the first load of a visit in a tab. It is read from what the browser
// already knows about this load, and nothing is written: no storage, no cookie (the CNIL's exemptions don't clearly cover a flag that
// is no choice of the visitor's, so there is none: the user's answer, docs/boot-plan.md, When it plays). A prerendered page is read
// once it is shown (app/os/layout.tsx).

/** What the browser says about this document's load. */
export type LoadSignals = {
  /** Navigation Timing's type: `navigate`, `reload`, `back_forward` or `prerender`; none when the browser gives none. */
  type?: string;
  /**
   * The Navigation API's index of this load's entry among the site's own run of entries in the tab (the same-origin entries next to
   * it): 0 for the first page of a visit; none without the API.
   */
  index?: number;
  /** `document.referrer`, empty when there is none. */
  referrer: string;
  /** The site's origin, `location.origin`. */
  origin: string;
};

function sameOrigin(referrer: string, origin: string): boolean {
  try {
    return new URL(referrer).origin === origin;
  } catch {
    return false;
  }
}

/**
 * Whether this load plays the boot. A reload and a move back or forward don't. Otherwise it plays when the load starts the site's
 * run in the tab: a fresh tab, a new tab opened from a link (on the site or elsewhere), a link from another site. A tab the browser
 * brings back (restored, duplicated) counts as a move back. A load after
 * another of the site's pages in the tab (a full load from a link, an address typed again) doesn't. One case the browser can't tell
 * without storage, accepted by the user: a tab that left for another site and comes back to this one by a link or an address (not
 * Back) plays it again. Without the Navigation API, a load whose referrer is one of the site's pages is a later load, so a new tab
 * opened from a link on the site doesn't play it there.
 */
export function bootsOnLoad({ type, index, referrer, origin }: LoadSignals): boolean {
  if (type === "reload" || type === "back_forward") return false;
  if (index !== undefined) return index === 0;
  return !sameOrigin(referrer, origin);
}

/** What `read` gives, or nothing if the browser throws on it. */
function attempt<T>(read: () => T): T | undefined {
  try {
    return read();
  } catch {
    return undefined;
  }
}

/** This load's signals, as the browser gives them: each read on its own, so one the browser throws on leaves the others. */
export function readLoadSignals(): LoadSignals {
  const index = attempt(() => (window as Window & { navigation?: { currentEntry?: { index: number } | null } }).navigation?.currentEntry?.index);
  return {
    type: attempt(() => (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type),
    index: typeof index === "number" && index >= 0 ? index : undefined,
    referrer: attempt(() => document.referrer) ?? "",
    origin: attempt(() => location.origin) ?? "",
  };
}

/** Whether this page load plays the boot. Restart plays it every time and doesn't ask. */
export const loadBoots = (signals: LoadSignals = readLoadSignals()) => bootsOnLoad(signals);
