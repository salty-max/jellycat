import type { ContactField } from "../../core/contact";

/** Where the form is drawn: the Contact window (the desktop's look) or the /contact page (the phone's). */
export type ContactLook = "desktop" | "phone";

/** What the form shows under the fields. `invalid` carries the fields the function refused. */
export type ContactState =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "sent" }
  | { kind: "fast" }
  | { kind: "failed" }
  | { kind: "invalid"; fields: ContactField[] };
