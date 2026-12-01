import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { copySelection, selectAll, selectedText, trackFocus } from "./edit";

// Edit's reading of the window in front: its frame (`data-window`, as the window layer draws it), its text and its fields.
let stop: () => void;
const writeText = vi.fn((text: string) => Promise.resolve(void text));
beforeEach(() => {
  document.body.innerHTML = `
    <div id="bar">Edit</div>
    <div data-window="readme"><div class="app-doc" tabindex="0"><p>I design and build</p><p>web and mobile apps.</p></div></div>
    <div data-window="contact"><input aria-label="Name" value="Max"><input type="email" aria-label="Email" value="max@jellycat.fr"><textarea aria-label="Message">Hello there</textarea><input name="trap" tabindex="-1" value=""></div>`;
  stop = trackFocus();
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  writeText.mockClear();
});
afterEach(() => {
  stop();
  Reflect.deleteProperty(navigator, "clipboard");
  document.getSelection()?.removeAllRanges();
});
const $ = <T extends Element>(selector: string) => document.querySelector<T>(selector)!;

describe("Copy", () => {
  it("copies the text selected inside the window, and nothing selected outside it", () => {
    expect(selectedText("readme")).toBe("");
    document.getSelection()?.selectAllChildren($(".app-doc"));
    expect(selectedText("readme")).toBe("I design and buildweb and mobile apps.");
    copySelection("readme");
    expect(writeText).toHaveBeenCalledExactlyOnceWith("I design and buildweb and mobile apps.");
    expect(selectedText("contact")).toBe("");
    document.getSelection()?.selectAllChildren($("#bar"));
    expect(selectedText("readme")).toBe("");
  });

  it("reads a field's own selection, kept after the focus left it; an e-mail field's can't be read", () => {
    const message = $<HTMLTextAreaElement>("textarea");
    message.focus();
    message.setSelectionRange(6, 11);
    $<HTMLElement>("#bar").focus();
    expect(selectedText("contact")).toBe("there");
    const email = $<HTMLInputElement>('input[type="email"]');
    email.focus();
    expect(selectedText("contact")).toBe("");
  });

  it("copies the page's selection over a field's older one: what shows selected is what is copied", () => {
    const message = $<HTMLTextAreaElement>("textarea");
    message.focus();
    message.setSelectionRange(0, 5);
    $<HTMLElement>("#bar").focus();
    document.getSelection()?.selectAllChildren($(".app-doc"));
    expect(selectedText("contact")).toBe("Hello");
    const to = document.createElement("p");
    to.textContent = "max@jellycat.fr";
    $('[data-window="contact"]').append(to);
    document.getSelection()?.selectAllChildren(to);
    expect(selectedText("contact")).toBe("max@jellycat.fr");
  });

  it("does nothing with nothing selected, or where the browser has no clipboard for the page", () => {
    copySelection("readme");
    expect(writeText).not.toHaveBeenCalled();
    Reflect.deleteProperty(navigator, "clipboard");
    document.getSelection()?.selectAllChildren($(".app-doc"));
    expect(() => copySelection("readme")).not.toThrow();
  });
});

describe("Select All", () => {
  it("selects the window's text and puts the focus there", () => {
    selectAll("readme");
    expect($(".app-doc")).toHaveFocus();
    expect(document.getSelection()?.toString()).toBe("I design and buildweb and mobile apps.");
  });

  it("selects the field the focus was last in, else the window's first one, never the form's hidden trap", () => {
    selectAll("contact");
    const name = $<HTMLInputElement>('input[aria-label="Name"]');
    expect(name).toHaveFocus();
    expect([name.selectionStart, name.selectionEnd]).toEqual([0, 3]);
    $<HTMLTextAreaElement>("textarea").focus();
    $<HTMLElement>("#bar").focus();
    selectAll("contact");
    const message = $<HTMLTextAreaElement>("textarea");
    expect(message).toHaveFocus();
    expect([message.selectionStart, message.selectionEnd]).toEqual([0, 11]);
  });
});
