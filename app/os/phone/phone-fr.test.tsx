import { render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router";
import { beforeEach, expect, test } from "vitest";
import { FOLDERS, PROJECTS, projectBySlug } from "../../core/projects";
import { CONTACT_EMAIL } from "../../core/studio";
import { folderName } from "../../i18n/common";
import { LocaleContext } from "../../i18n/locale";
import { ControlPanelSheet } from "./control-panel-sheet";
import { PhoneHeader } from "./header";
import { PhoneHome } from "./home";
import { PhoneProject } from "./project";
import { stubDialog } from "./test-dialog";
import { phoneText } from "./text";
import { PhoneViewer } from "./viewer-dialog";

// The phone on a French page (docs/i18n-plan.md, "One language per page"): its own words in French, through the glossary. The English
// is what every other test of the phone reads; e2e/i18n-phone.spec.ts walks both languages in the browser.

beforeEach(() => void stubDialog());

const inFrench = (ui: ReactNode) =>
  render(
    <LocaleContext.Provider value="fr">
      <MemoryRouter>{ui}</MemoryRouter>
    </LocaleContext.Provider>,
  );

test("the header names the Control Panel's button in French", () => {
  inFrench(<PhoneHeader onOpenPanel={() => {}} />);
  expect(screen.getByRole("button", { name: "Panneau de configuration" })).toBeInTheDocument();
});

test("the home page: the folders' names and counts, the Readme's tab and bar, the sections and their cards, in French", () => {
  inFrench(<PhoneHome />);
  const tabs = screen.getByRole("navigation", { name: "Sur cette page" });
  expect(within(tabs).getAllByRole("link").map((link) => link.textContent)).toEqual([
    ...FOLDERS.map((folder) => `${folderName(folder, "fr")} ${PROJECTS.filter((project) => project.folder === folder).length}`),
    "Lisez-moi",
  ]);
  expect(screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)).toEqual([
    "Web4 éléments",
    "Addons11 éléments",
    "Moteurs1 élément",
    "Outils3 éléments",
    "Lisez-moi",
    "Labo",
    "Contact",
  ]);
  // A project's kind, from the glossary; its count of pictures.
  const hundo = screen.getByRole("link", { name: "Hundo" }).closest("li")!;
  expect(within(hundo).getByText("Application web")).toBeInTheDocument();
  expect(within(hundo).getByText("3 images")).toBeInTheDocument();
  // The e-mail's row, and the two cards below the folders.
  expect(screen.getAllByText("E-mail")).toHaveLength(2);
  expect(screen.getByText("Bac à sable dans le navigateur pour la VM Gero.")).toBeInTheDocument();
  expect(screen.getByText(`Un message depuis cette page part par e-mail à ${CONTACT_EMAIL}.`)).toBeInTheDocument();
});

test("a project's page: the folder, the kind, the facts, the pictures and the neighbours, in French", () => {
  inFrench(<PhoneProject project={projectBySlug("hundo")!} blocks={null} onOpenPicture={() => {}} />);
  expect(screen.getByRole("link", { name: "Web" })).toHaveAttribute("href", "/#web");
  expect(screen.getByText("Application web")).toBeInTheDocument();
  for (const label of ["Technologies", "Lien", "Source"]) expect(screen.getByText(label)).toHaveClass("text-phosphor-dim");
  expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Captures3 images");
  // The no-break space before the colon stays (Testing Library would fold it into a space).
  expect(screen.getByRole("region", { name: "README" }).querySelector("p")?.textContent).toBe("README\u00a0: chargement impossible");
  // Hundo is the first project: a next one and no previous.
  const row = screen.getByRole("navigation", { name: "Projets" });
  expect(within(row).getByRole("link").textContent).toBe(`Suivant${PROJECTS[1]!.name}`);
});

test("a project outside Web links back to its folder by its French name", () => {
  inFrench(<PhoneProject project={projectBySlug("gero")!} blocks={null} onOpenPicture={() => {}} />);
  expect(screen.getByRole("link", { name: "Moteurs" })).toHaveAttribute("href", "/#engines");
});

test("the viewer: its name, the count and its buttons in French", () => {
  inFrench(<PhoneViewer slug="hundo" start={0} onClose={() => {}} />);
  const viewer = screen.getByRole("dialog", { name: "Captures d'écran de Hundo" });
  expect(within(viewer).getByRole("status")).toHaveTextContent("1 sur 3");
  for (const name of ["Précédente", "Suivante", "Fermer"]) expect(within(viewer).getByRole("button", { name })).toBeInTheDocument();
});

test("the viewer's name elides `de` before a name that starts with a vowel", () => {
  const { screenshotsOf } = phoneText.fr;
  expect(screenshotsOf("Hundo")).toBe("Captures d'écran de Hundo");
  expect(screenshotsOf("addon-kit")).toBe("Captures d'écran d'addon-kit");
  expect(screenshotsOf("Écho")).toBe("Captures d'écran d'Écho");
});

test("the Control Panel's sheet: its title and its close box in French", () => {
  inFrench(<ControlPanelSheet onClose={() => {}} />);
  const sheet = screen.getByRole("dialog", { name: "Panneau de configuration" });
  expect(within(sheet).getByRole("heading", { level: 2, name: "Panneau de configuration" })).toBeInTheDocument();
  expect(within(sheet).getByRole("button", { name: "Fermer" })).toBeInTheDocument();
});
