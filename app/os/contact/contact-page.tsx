import { useText } from "../../i18n/text";
import { ContactRows } from "../phone/contact-rows";
import { ContactForm } from "./contact-form";
import { contactText } from "./text";

/** The /contact page on a phone, in the page's language: `Contact` as the `h1`, the contact rows as on the home page, then the form. */
export function PhoneContact() {
  const t = useText(contactText);
  return (
    <div className="ph-wrap">
      <section aria-labelledby="ph-contact" className="ct-intro">
        <h1 id="ph-contact" className="ph-h1">
          {t.contact}
        </h1>
        <ContactRows />
      </section>
      <ContactForm look="phone" />
    </div>
  );
}
