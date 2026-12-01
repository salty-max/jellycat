import { lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from "react";
import { Outlet } from "react-router";
import type { OsPage } from "../os-route";
import type { PhoneOutletContext } from "./outlet";
import { PhonePage } from "./page";
import { PhoneViewer } from "./viewer-dialog";
// The README's styles stay in the root's stylesheets, though the project page that uses them comes with its route: that route takes
// any slug, so 404.html (prerendered for the not-found route) hydrates under it at /projects/no-such, and a stylesheet of the
// project route's own would be a link in the head that 404.html lacks, a hydration mismatch. A route that matches only its own
// prerendered addresses can bring its own.
import "../readme/readme.css";

type ViewerState = { slug: string; start: number; opener: HTMLElement };
type SheetProps = { onClose: () => void; returnFocus?: HTMLElement | null };

type SheetComponent = (props: SheetProps) => ReactNode;
type Sheets = { ControlPanelSheet: SheetComponent; AboutSheet: SheetComponent };

// The sheets' code (the desktop Control Panel's radios and checkboxes, About's credits) is a chunk of its own, so the page doesn't wait
// for it; it is fetched once the browser is idle, and is there by the time the header's or the footer's button is pressed.
let sheetsChunk: Promise<Sheets | null> | null = null;
function loadSheets() {
  sheetsChunk ??= import("./sheets").then(
    (module) => module,
    () => null,
  );
  return sheetsChunk;
}
const lazySheet = (name: keyof Sheets) => lazy(() => loadSheets().then((sheets) => ({ default: sheets?.[name] ?? SheetUnavailable })));
let ControlPanelSheet = lazySheet("ControlPanelSheet");
let AboutSheet = lazySheet("AboutSheet");

/**
 * A sheet whose code could not be loaded (the connection dropped, or an old page after a deploy): it closes at once, its button goes
 * back to closed, and the next press tries the download again. `lazy` keeps what it first loaded, so new ones are made.
 */
function SheetUnavailable({ onClose }: SheetProps) {
  useEffect(() => {
    sheetsChunk = null;
    ControlPanelSheet = lazySheet("ControlPanelSheet");
    AboutSheet = lazySheet("AboutSheet");
    onClose();
  }, [onClose]);
  return null;
}

/**
 * The OS on a phone: the page the address names, which is its route's element (each OS route draws its page for the phone, so a page's
 * code comes in its route's chunk, not in the root's), and its dialogs. A picture opens the viewer at it, the header's button
 * opens the Control Panel's sheet, the footer's `Jelly-OS 1.0` the About sheet; each mounts open, unmounts on close, and gives the focus
 * back to what opened it. Nothing here reads the screen, so the prerendered markup and the first client render are the same.
 */
export function PhoneLayout({ route }: { route: OsPage | undefined }) {
  const [panel, setPanel] = useState<HTMLElement | null>(null);
  const [about, setAbout] = useState<HTMLElement | null>(null);
  const [viewer, setViewer] = useState<ViewerState | null>(null);
  // A move to another page while the viewer was open (a script, a link): its pictures aren't this page's.
  if (viewer && viewer.slug !== route?.params.slug) setViewer(null);
  const outlet = useMemo<PhoneOutletContext>(() => ({ onOpenPicture: (slug, start, opener) => setViewer({ slug, start, opener }) }), []);

  useEffect(() => {
    // Safari has no requestIdleCallback: a moment after the page is up does as well.
    if (typeof requestIdleCallback === "function") {
      const id = requestIdleCallback(() => void loadSheets());
      return () => cancelIdleCallback(id);
    }
    const timer = setTimeout(() => void loadSheets(), 1000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      <PhonePage onOpenPanel={setPanel} panelOpen={panel !== null} onOpenAbout={setAbout} aboutOpen={about !== null}>
        <Outlet context={outlet} />
      </PhonePage>
      {/* Beside the page, not in it: the page's own rules (its buttons' reset) aren't the dialogs'. */}
      {viewer && <PhoneViewer slug={viewer.slug} start={viewer.start} returnFocus={viewer.opener} onClose={() => setViewer(null)} />}
      {panel && (
        <Suspense fallback={null}>
          <ControlPanelSheet returnFocus={panel} onClose={() => setPanel(null)} />
        </Suspense>
      )}
      {about && (
        <Suspense fallback={null}>
          <AboutSheet returnFocus={about} onClose={() => setAbout(null)} />
        </Suspense>
      )}
    </>
  );
}
