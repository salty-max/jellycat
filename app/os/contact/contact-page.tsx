import { commonText } from "../../i18n/common";
import { useText } from "../../i18n/text";
import { ContactRows } from "../phone/contact-rows";
import { ContactForm } from "./contact-form";

/** The /contact page on a phone, in the page's language: `Contact` as the `h1`, the contact rows as on the home page, then the form. */
export function PhoneContact() {
  const { contact } = useText(commonText);
  return (
    <div className="ph-wrap">
      <section aria-labelledby="ph-contact" className="ct-intro">
        <h1 id="ph-contact" className="ph-h1">
          {contact}
        </h1>
        <ContactRows />
      </section>
      <ContactForm look="phone" />
    </div>
  );
}
