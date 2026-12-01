// Edit's two items, on the front window's text (docs/design.md Desktop): Copy puts what is selected there on the clipboard, Select All
// selects the window's text. The text is what a visitor can select: a README's, the legal notice's or the Lab's output, and the fields
// of Contact, the Lab and the Terminal. Pressing the menu bar leaves a selection where it was (the bar can't be selected), so both read
// it as it stands when the menu opens.

/** The apps whose windows hold text to copy, and so have an Edit menu. */
export const EDIT_APPS: ReadonlySet<string> = new Set(["readme", "project-readme", "legal", "contact", "lab", "terminal"]);

/** A field Select All and Copy work in (a text input or a text area; not the form's hidden trap, which takes no focus). */
const FIELD = 'textarea, input:not([type="hidden"], [tabindex="-1"])';
/** A block of text the visitor can select: a text window's document, the Lab's output. */
const TEXT = ".app-doc, .app-lab-out";

const frameOf = (windowId: string) => document.querySelector<HTMLElement>(`[data-window="${CSS.escape(windowId)}"]`);

// The field or text block each window had the focus in last: Select All acts on it, and Copy reads a field's selection from it.
const lastFocus = new Map<string, HTMLElement>();

/** Watches where the focus goes in the windows. Call it once, while the desktop is mounted; it returns the cleanup. */
export function trackFocus(): () => void {
  const onFocusIn = (event: FocusEvent) => {
    const target = event.target;
    if (!(target instanceof HTMLElement) || !target.matches(`${FIELD}, ${TEXT}`)) return;
    const frame = target.closest<HTMLElement>("[data-window]");
    if (frame?.dataset.window) lastFocus.set(frame.dataset.window, target);
  };
  document.addEventListener("focusin", onFocusIn);
  return () => {
    document.removeEventListener("focusin", onFocusIn);
    lastFocus.clear();
  };
}

const isField = (element: Element): element is HTMLInputElement | HTMLTextAreaElement =>
  element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement;

/**
 * The text selected in a window: the page's selection inside the window, which is what shows (a selection in a field it left is no
 * longer drawn), else the selection of the field it last had the focus in. Empty when there is none.
 */
export function selectedText(windowId: string): string {
  const frame = frameOf(windowId);
  if (!frame) return "";
  const selection = document.getSelection();
  if (selection && !selection.isCollapsed && selection.anchorNode && selection.focusNode && frame.contains(selection.anchorNode) && frame.contains(selection.focusNode)) {
    const text = selection.toString();
    if (text) return text;
  }
  const field = lastFocus.get(windowId);
  // A field keeps its selection when the focus leaves it. An e-mail field has no selection a page can read (`selectionStart` is null).
  if (field && frame.contains(field) && isField(field) && field.selectionStart !== null && field.selectionEnd !== null && field.selectionStart !== field.selectionEnd)
    return field.value.slice(field.selectionStart, field.selectionEnd);
  return "";
}

/** Whether this browser lets a page write to the clipboard (a secure page, from a click or a key). */
export const canCopy = () => typeof navigator !== "undefined" && typeof navigator.clipboard?.writeText === "function";

/** Copy: the window's selection on the clipboard. From the menu item's click, which is the gesture the browser asks for. */
export function copySelection(windowId: string): void {
  const text = selectedText(windowId);
  if (text && canCopy()) void navigator.clipboard.writeText(text).catch(() => {});
}

/**
 * Select All: the whole of the field or text the window last had the focus in, else of its first one, and the focus there, so the
 * selection shows and the keyboard carries on from it. Run once the menu has closed, so the menu handing the focus back to its title
 * doesn't take it away again.
 */
export function selectAll(windowId: string): void {
  const frame = frameOf(windowId);
  if (!frame) return;
  const last = lastFocus.get(windowId);
  const target = last && frame.contains(last) ? last : frame.querySelector<HTMLElement>(`${FIELD}, ${TEXT}`);
  if (!target) return;
  target.focus({ preventScroll: true });
  if (isField(target)) target.select();
  else {
    const range = document.createRange();
    range.selectNodeContents(target);
    document.getSelection()?.removeAllRanges();
    document.getSelection()?.addRange(range);
  }
}
