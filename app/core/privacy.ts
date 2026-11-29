// The contact form's privacy notice (docs/phase-2.md, Q8 and N1): shown under the form's fields, on /contact and in the Contact
// window. Its words are the user's to approve; a change to them goes back to the user.

import { CONTACT_EMAIL, type Span, type TextFile } from "./studio";

/**
 * Who the data's controller is, by name (GDPR art. 13: the controller's identity): "Jellycat Studio" is nobody's legal name while the
 * publisher has no registered business. The user's answer, 29 Nov 2026: "Full name in the notice (Recommended)", his name and
 * nothing else of him (no address, no phone).
 */
export const CONTROLLER = "Maxime Blanc";

/** The company that sends the form's e-mail (docs/phase-2.md, Q1). */
export const PROCESSOR = "Resend";

/** How long Resend keeps a sent e-mail on the free plan (its pricing page). */
export const RETENTION_DAYS = 30;

/**
 * Where Resend sends from: the region picked when jellycat.fr is added there (U1), named as Resend's regions page names it
 * (North Virginia, Ireland, São Paulo or Tokyo): Ireland (eu-west-1), the user's pick in U1. The region only decides where the e-mail
 * is sent from: Resend stores what it keeps (the message, its logs) in the United States whatever the region (its regions page,
 * "Data Residency", and its GDPR page, read 22 Nov 2026), so the notice says so.
 */
export const SENDING_REGION = "Ireland";

const email: Span = { text: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` };

/** What covers the transfer to the US: Resend's DPA (section 6) relies on the EU's standard contractual clauses. */
export const SAFEGUARD = "the EU's standard contractual clauses";

/**
 * The site's host, which sees every request, the form's included (its privacy notice: it collects visitors' IP addresses). Its DPA
 * (vercel.com/legal/dpa, updated 17 Mar 2026, part of the Pro agreement) covers transfers from the EEA to the US with the same
 * clauses, the EU's 2021 standard contractual clauses (section 13.3, Schedule 3), so the notice says "also under those clauses"
 * (the user's answer, 26 Nov 2026).
 */
export const HOST = "Vercel";

/**
 * How long Vercel keeps the site's runtime logs: 30 days with Observability Plus, 1 day without (its runtime logs page). Read
 * 26 Nov 2026 with GETs: the team has Observability Plus (its billing record) and no project has it turned off
 * (`/v1/observability/manage/configuration/projects` lists none). Turned off, this becomes 1 and the notice goes back to the user.
 * The notice doesn't say the IP address is in those logs: Vercel's docs list no such field, and there were no entries to check.
 */
export const HOST_LOG_DAYS = 30;

/** The authority a visitor can complain to (GDPR Art. 13 asks the notice to say so): the CNIL, the user's answer (Q8). */
export const AUTHORITY = "the CNIL, France's data protection authority";

/**
 * Who receives what and who the controller is, why and on what basis, who sends it, from where, under what safeguard and for how
 * long it is kept, what the host sees and keeps, then where to see, correct, delete or object, and who else hears a complaint. The
 * basis, the safeguard, the host's logs and the CNIL are the user's answers to N1's questions (Q8); the controller's name is the
 * answer of 29 Nov 2026 (`CONTROLLER`). The first person ("I receive", "my interest", "My inbox") is the answer of 30 Nov 2026,
 * "Soften the wording": the processing is a person's, not a studio's, while the publisher has no registered business.
 */
export const PRIVACY_NOTICE: TextFile = [
  [
    "I receive your name, email and message to answer you. ",
    `The controller is ${CONTROLLER}. `,
    "The legal basis is my interest in answering messages sent to me. ",
    `${PROCESSOR}, a US company, sends them from ${SENDING_REGION} and keeps them ${RETENTION_DAYS} days in the US, `,
    `under ${SAFEGUARD}. `,
    "My inbox keeps them while the exchange lasts. ",
    `${HOST}, which hosts this site, sees each request's IP address and keeps the site's logs ${HOST_LOG_DAYS} days, also under those clauses.`,
  ],
  ["To see, correct or delete your data, or to object to its use, write to ", email, `. You can also complain to ${AUTHORITY}.`],
];

/** `SENDING_REGION`, `SAFEGUARD` and `AUTHORITY` as the French notice says them: each changes with its English (a test pairs them). */
export const SENDING_REGION_FR = "l'Irlande";
export const SAFEGUARD_FR = "les clauses contractuelles types de l'UE";
export const AUTHORITY_FR = "la CNIL";

/**
 * The notice in French, for the French mentions légales (app/core/legal.ts): the same facts, line for line, from the same constants.
 * "intérêt légitime" is the GDPR basis's French name where the English says "my interest". A translation of the user's
 * approved words, which the user reads and approves in turn (the mentions légales card, 29 Nov 2026).
 */
export const PRIVACY_NOTICE_FR: TextFile = [
  [
    "Je reçois votre nom, votre e-mail et votre message pour vous répondre. ",
    `Le responsable du traitement est ${CONTROLLER}. `,
    "La base légale est mon intérêt légitime à répondre aux messages qu'on m'envoie. ",
    `${PROCESSOR}, une société américaine, les envoie depuis ${SENDING_REGION_FR} et les conserve ${RETENTION_DAYS} jours aux États-Unis, `,
    `sous ${SAFEGUARD_FR}. `,
    "Ma boîte de réception les garde le temps de l'échange. ",
    `${HOST}, qui héberge ce site, voit l'adresse IP de chaque requête et garde les journaux du site ${HOST_LOG_DAYS} jours, sous ces mêmes clauses.`,
  ],
  [
    "Pour consulter, corriger ou supprimer vos données, ou vous opposer à leur utilisation, écrivez à ",
    email,
    `. Vous pouvez aussi adresser une réclamation à ${AUTHORITY_FR}.`,
  ],
];
