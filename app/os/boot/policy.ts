/** Set once a tab has started a boot: a later load in the same tab keeps the still boot screen. */
export const BOOTED_KEY = "jelly-os:booted";

/**
 * Whether this load plays the boot: the first one in a tab. It claims the tab, so a reload (even one in the middle of the boot) and
 * a page opened from a link in the same tab don't play it again. Storage that throws (a private window, blocked storage) plays it,
 * as a first visit. Restart plays it every time and doesn't ask.
 */
export function claimLoadBoot(storage: Pick<Storage, "getItem" | "setItem"> | null = safeSession()): boolean {
  try {
    if (!storage) return true;
    if (storage.getItem(BOOTED_KEY)) return false;
    storage.setItem(BOOTED_KEY, "1");
    return true;
  } catch {
    return true;
  }
}

function safeSession(): Storage | null {
  try {
    return sessionStorage;
  } catch {
    return null;
  }
}
