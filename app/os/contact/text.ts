// The contact form's words (docs/i18n-plan.md, 2), in the Contact window and on the /contact page. The privacy notice is the user's
// approved words in each language (app/core/privacy.ts `PRIVACY_NOTICE`, `PRIVACY_NOTICE_FR`), drawn as they are. The function
// answers with codes, not words (app/os/contact/send.ts): what a visitor reads is here.

import { texts } from "../../i18n/text";

export const contactText = texts(
  {
    /** The page's `h1`, the home page's section and its card. */
    contact: "Contact",
    /** The fields' labels, and the e-mail's row on the home page and the contact page. */
    name: "Name",
    email: "Email",
    message: "Message",
    /** The window's first line: who the message goes to. */
    to: "To",
    send: "Send",
    /** The state under the fields. */
    sending: "Sending...",
    sent: "Message sent.",
    fast: "Could not send the message. Try again.",
    /** A failure, before the address (a link) and its full stop. */
    failed: "Could not send the message. Write to ",
    /** What a field the function refused says under it. */
    nameError: "Enter a name.",
    emailError: "Enter a valid email address.",
    messageError: "Enter a message.",
    /** The phone's line over the notice, and the home page's Contact card: the page's description (app/core/pages.ts) in each language. */
    line: (email: string) => `A message from this page goes by email to ${email}.`,
    /** The notice's section, as a screen reader names it. */
    notice: "Privacy notice",
  },
  {
    contact: "Contact",
    name: "Nom",
    email: "E-mail",
    message: "Message",
    to: "À",
    send: "Envoyer",
    sending: "Envoi en cours...",
    sent: "Message envoyé.",
    fast: "Le message n'a pas pu être envoyé. Réessayez.",
    failed: "Le message n'a pas pu être envoyé. Écrivez à ",
    nameError: "Saisissez un nom.",
    emailError: "Saisissez une adresse e-mail valide.",
    messageError: "Saisissez un message.",
    line: (email) => `Un message depuis cette page part par e-mail à ${email}.`,
    notice: "Confidentialité",
  },
);
