import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { pageByPath } from "../../core/pages";
import { PRIVACY_NOTICE_FR } from "../../core/privacy";
import { CONTACT_EMAIL, plainText } from "../../core/studio";
import { LOCALES, LocaleContext } from "../../i18n/locale";
import { ContactForm } from "./contact-form";
import { PhoneContact } from "./contact-page";
import { contactText } from "./text";

// The contact form on a French page: its labels, its states and its errors in French, the notice in the user's approved French
// (app/core/privacy.ts `PRIVACY_NOTICE_FR`), word for word.

const answer = (status: number, body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } }));

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  fetchMock = vi.fn(() => answer(200, { ok: true }));
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const inFrench = (look: "desktop" | "phone") =>
  render(
    <LocaleContext.Provider value="fr">
      <ContactForm look={look} />
    </LocaleContext.Provider>,
  );

async function fill() {
  await userEvent.type(screen.getByLabelText("Nom"), "Ada");
  await userEvent.type(screen.getByLabelText("E-mail"), "ada@example.com");
  await userEvent.type(screen.getByLabelText("Message"), "Bonjour.");
}

test("the window's look: À, the three fields, the notice in French and Envoyer", () => {
  inFrench("desktop");
  expect(screen.getByText("À")).toHaveClass("text-phosphor-dim");
  for (const label of ["Nom", "E-mail", "Message"]) expect(screen.getByLabelText(label)).toBeInTheDocument();
  const notice = screen.getByRole("region", { name: "Confidentialité" });
  expect(notice.textContent).toBe(plainText(PRIVACY_NOTICE_FR).replaceAll("\n", ""));
  expect(within(notice).getByRole("link", { name: CONTACT_EMAIL })).toHaveAttribute("href", `mailto:${CONTACT_EMAIL}`);
  expect(screen.getByRole("button", { name: "Envoyer" })).toBeInTheDocument();
});

test("the page's look: the line over the notice is the contact page's description, in each language", () => {
  for (const locale of LOCALES) {
    expect(contactText[locale].line(CONTACT_EMAIL)).toBe(pageByPath("/contact", locale)!.description);
  }
  inFrench("phone");
  expect(screen.getByText(`Un message depuis cette page part par e-mail à ${CONTACT_EMAIL}.`)).toBeInTheDocument();
});

test("a message sent says so in French", async () => {
  inFrench("phone");
  await fill();
  await userEvent.click(screen.getByRole("button", { name: "Envoyer" }));
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Message envoyé."));
});

test("a failure says so in French and names the address as a link", async () => {
  fetchMock.mockImplementation(() => answer(500, { error: "send" }));
  inFrench("desktop");
  await fill();
  await userEvent.click(screen.getByRole("button", { name: "Envoyer" }));
  const status = screen.getByRole("status");
  await waitFor(() => expect(status).toHaveTextContent(`Le message n'a pas pu être envoyé. Écrivez à ${CONTACT_EMAIL}.`));
  expect(within(status).getByRole("link", { name: CONTACT_EMAIL })).toHaveAttribute("href", `mailto:${CONTACT_EMAIL}`);
});

test("a form sent too soon asks to try again, in French", async () => {
  fetchMock.mockImplementation(() => answer(400, { error: "fast" }));
  inFrench("phone");
  await fill();
  await userEvent.click(screen.getByRole("button", { name: "Envoyer" }));
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Le message n'a pas pu être envoyé. Réessayez."));
});

test("a refused field says what to do under it, in French", async () => {
  fetchMock.mockImplementation(() => answer(400, { error: "invalid", fields: ["name", "email", "message"] }));
  inFrench("phone");
  await fill();
  await userEvent.click(screen.getByRole("button", { name: "Envoyer" }));
  await waitFor(() => expect(screen.getByLabelText("Nom")).toHaveAccessibleDescription("Saisissez un nom."));
  expect(screen.getByLabelText("E-mail")).toHaveAccessibleDescription("Saisissez une adresse e-mail valide.");
  expect(screen.getByLabelText("Message")).toHaveAccessibleDescription("Saisissez un message.");
});

test("the /contact page: Contact as the h1 and the e-mail's row labelled in French", () => {
  render(
    <LocaleContext.Provider value="fr">
      <PhoneContact />
    </LocaleContext.Provider>,
  );
  expect(screen.getByRole("heading", { level: 1, name: "Contact" })).toBeInTheDocument();
  const intro = screen.getByRole("region", { name: "Contact" });
  expect(within(intro).getByText("E-mail")).toHaveClass("text-phosphor-dim");
});
