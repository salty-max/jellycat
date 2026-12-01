// When the desktop started in this tab (`uptime`): its first start, or its last Restart (or Shut Down and the click after it). The
// desktop marks it when it opens its Readme on a fresh start; a desktop that remounts with its windows (the window crossed the
// breakpoint and back) doesn't. Kept in memory only: nothing is stored, and a reload starts the count again.

let started: Date | null = null;

export function markStarted(at: Date = new Date()) {
  started = at;
}

/** The desktop's start, or, where no desktop has started (a story, a test), the page's load. */
export const startedAt = (): Date => started ?? new Date(performance.timeOrigin);
