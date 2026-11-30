import { describe, expect, it } from "vitest";
import { windowTitle } from "./titles";

const named = (app: string, props: Record<string, unknown> = {}, title?: string) => ({ app, props, ...(title === undefined ? {} : { title }) });

describe("a window's title", () => {
  it("is derived from what the window holds, in each language", () => {
    const cases: [ReturnType<typeof named>, string, string][] = [
      [named("folder", { folder: "projects" }), "Projects", "Projets"],
      [named("folder", { folder: "hd" }), "Jelly HD", "Jelly HD"],
      [named("folder", { folder: "trash" }), "Trash", "Corbeille"],
      [named("folder", { folder: "engines" }), "Engines", "Moteurs"],
      [named("info", { slug: "hundo" }), "Hundo Info", "Infos de Hundo"],
      [named("project-readme", { slug: "hundo" }), "Hundo Readme", "Lisez-moi de Hundo"],
      [named("viewer", { slug: "lorekeepers-codex" }), "Lorekeeper's Codex Screenshots", "Captures d'écran de Lorekeeper's Codex"],
      [named("readme"), "Readme", "Lisez-moi"],
      [named("terminal"), "Terminal", "Terminal"],
      [named("lab"), "Lab", "Labo"],
      [named("contact"), "Contact", "Contact"],
      [named("panel"), "Control Panel", "Panneau de configuration"],
      [named("legal"), "Legal notice", "Mentions légales"],
    ];
    for (const [window, english, french] of cases) {
      expect(windowTitle(window, "en"), window.app).toBe(english);
      expect(windowTitle(window, "fr"), window.app).toBe(french);
    }
  });

  it("drops the vowel of `de` before a name that starts with one", () => {
    expect(windowTitle(named("info", { slug: "addon-kit" }), "fr")).toBe("Infos d'addon-kit");
    expect(windowTitle(named("project-readme", { slug: "addon-kit" }), "fr")).toBe("Lisez-moi d'addon-kit");
    expect(windowTitle(named("info", { slug: "harness" }), "fr")).toBe("Infos de harness");
  });

  it("is a window's own title for an app the desktop doesn't name, else the app", () => {
    expect(windowTitle(named("note", {}, "Note"), "fr")).toBe("Note");
    expect(windowTitle(named("note"), "fr")).toBe("note");
  });
});
