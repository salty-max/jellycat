import {
  AUTHORITY,
  HOST,
  HOST_LOG_DAYS,
  PRIVACY_NOTICE,
  PRIVACY_NOTICE_FR,
  PROCESSOR,
  RETENTION_DAYS,
  CONTROLLER,
  SAFEGUARD,
  SENDING_REGION,
  SENDING_REGION_FR,
  SAFEGUARD_FR,
  AUTHORITY_FR,
} from "./privacy";
import { CONTACT_EMAIL, plainText } from "./studio";

const text = plainText(PRIVACY_NOTICE);

test("no em dash or en dash", () => {
  expect(text).not.toMatch(/[\u2014\u2013]/);
});

test("the address is CONTACT_EMAIL, as a mailto link", () => {
  expect(PRIVACY_NOTICE.flat()).toContainEqual({ text: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` });
});

test("it names the processor and how long it keeps the e-mail", () => {
  expect(PROCESSOR).toBe("Resend");
  expect(RETENTION_DAYS).toBe(30);
  expect(text).toContain(PROCESSOR);
  expect(text).toContain(`${RETENTION_DAYS} days`);
});

test("it says the kept copy is in the US, whatever the sending region", () => {
  expect(text).toContain(`keeps them ${RETENTION_DAYS} days in the US`);
});

test("it names the transfer's safeguard and what the host logs, for how long", () => {
  expect(text).toContain(`in the US, under ${SAFEGUARD}.`);
  expect(SAFEGUARD).toBe("the EU's standard contractual clauses");
  expect([1, 30]).toContain(HOST_LOG_DAYS);
  expect(text).toContain(
    `${HOST}, which hosts this site, sees each request's IP address and keeps the site's logs ${HOST_LOG_DAYS} days, also under those clauses.`,
  );
});

test("the sending region is Resend's real one, Ireland (U1), with no placeholder left", () => {
  expect(SENDING_REGION).toBe("Ireland");
  expect(text).toContain("sends them from Ireland and keeps them");
  expect(text).not.toMatch(/placeholder|\[|\]/i);
});

test("it gives the legal basis, the right to object it brings, and the authority to complain to", () => {
  expect(text).toContain("or to object to its use");
  expect(text).toContain("The legal basis is the studio's interest in answering messages sent to it.");
  expect(text).toContain(`You can also complain to ${AUTHORITY}.`);
  expect(AUTHORITY).toMatch(/^the CNIL\b/);
});

test("every link is mailto or https, and no span is empty", () => {
  for (const span of PRIVACY_NOTICE.flat()) {
    if (typeof span === "string") expect(span).not.toBe("");
    else expect(span.href).toMatch(/^(mailto:[^\s@]+@[^\s@]+|https:\/\/\S+)$/);
  }
});

test("the words are the ones put to the user (Q8): a change goes back to the user", () => {
  expect(text).toBe(
    `Jellycat Studio receives your name, email and message to answer you. The controller is Maxime Blanc. The legal basis is the studio's interest in answering messages sent to it. Resend, a US company, sends them from Ireland and keeps them 30 days in the US, under the EU's standard contractual clauses. The studio's inbox keeps them while the exchange lasts. Vercel, which hosts this site, sees each request's IP address and keeps the site's logs 30 days, also under those clauses.\n` +
      `To see, correct or delete your data, or to object to its use, write to ${CONTACT_EMAIL}. You can also complain to the CNIL, France's data protection authority.`,
  );
});

test("the French notice, for the mentions légales: the same facts from the same constants, the user's to approve", () => {
  expect(plainText(PRIVACY_NOTICE_FR)).toBe(
    `Jellycat Studio reçoit votre nom, votre e-mail et votre message pour vous répondre. Le responsable du traitement est Maxime Blanc. La base légale est l'intérêt légitime du studio à répondre aux messages qu'on lui envoie. Resend, une société américaine, les envoie depuis l'Irlande et les conserve 30 jours aux États-Unis, sous les clauses contractuelles types de l'UE. La boîte de réception du studio les garde le temps de l'échange. Vercel, qui héberge ce site, voit l'adresse IP de chaque requête et garde les journaux du site 30 jours, sous ces mêmes clauses.\n` +
      `Pour consulter, corriger ou supprimer vos données, ou vous opposer à leur utilisation, écrivez à ${CONTACT_EMAIL}. Vous pouvez aussi adresser une réclamation à la CNIL.`,
  );
  // The region, the safeguard and the authority are said in French from constants of their own, which change with the English ones:
  // a change to an English one fails here until its French follows.
  expect([SENDING_REGION, SENDING_REGION_FR]).toEqual(["Ireland", "l'Irlande"]);
  expect([SAFEGUARD, SAFEGUARD_FR]).toEqual(["the EU's standard contractual clauses", "les clauses contractuelles types de l'UE"]);
  expect([AUTHORITY, AUTHORITY_FR]).toEqual(["the CNIL, France's data protection authority", "la CNIL"]);
  expect(PRIVACY_NOTICE_FR.length).toBe(PRIVACY_NOTICE.length);
  expect(PRIVACY_NOTICE_FR.flat()).toContainEqual({ text: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` });
});

test("both notices name the controller, by name alone: no address, no phone", () => {
  expect(CONTROLLER).toBe("Maxime Blanc");
  expect(text).toContain(`The controller is ${CONTROLLER}.`);
  expect(plainText(PRIVACY_NOTICE_FR)).toContain(`Le responsable du traitement est ${CONTROLLER}.`);
  for (const notice of [PRIVACY_NOTICE, PRIVACY_NOTICE_FR]) expect(plainText(notice)).not.toMatch(/\+33|\b0\d( ?\d\d){4}\b|rue |avenue /i);
});
