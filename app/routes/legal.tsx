import { pageByPath } from "../core/pages";
import { pageMeta } from "../core/site";
import { metaLocale } from "../i18n/locale";
import { PhoneLegal } from "../os/legal/legal-page";
import { osRoute } from "../os/os-route";
import type { Route } from "./+types/legal";

// /legal-notice, prerendered (app/core/pages.ts lists it). The desktop opens the Mentions légales window over Projects at this
// address, as /contact opens Contact; closing it goes back to `/`.
export const meta: Route.MetaFunction = ({ matches }) => pageMeta(pageByPath("/legal-notice", metaLocale(matches))!);

// The root draws the OS on this page (app/os/layout.tsx).
export const handle = osRoute("legal");

// The phone's page, drawn by the phone layout inside its own: its code comes in this route's chunk, the desktop never draws it. The
// stylesheet it brings is for this address alone, so 404.html's head doesn't change.
export default function Legal() {
  return <PhoneLegal />;
}
