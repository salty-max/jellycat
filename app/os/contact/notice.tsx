import { PRIVACY_NOTICE, PRIVACY_NOTICE_FR } from "../../core/privacy";
import { useLocale } from "../../i18n/locale";
import { contactText } from "./text";

/**
 * The privacy notice (app/core/privacy.ts, the user's approved words, and their approved French on a French page), each line a paragraph
 * in the dim tone, the address a link. On the desktop it sits in a box of its own that scrolls when the words outrun it, so the box is a
 * tab stop (its keys scroll it, and axe wants a scrolling region reachable from the keyboard); on the phone the page scrolls and the
 * notice is plain text.
 */
export function Notice({ scrolls }: { scrolls: boolean }) {
  const locale = useLocale();
  const notice = locale === "fr" ? PRIVACY_NOTICE_FR : PRIVACY_NOTICE;
  return (
    <section aria-label={contactText[locale].notice} className="ct-notice text-phosphor-dim" tabIndex={scrolls ? 0 : undefined}>
      {notice.map((line, index) => (
        <p key={index}>
          {line.map((span, at) =>
            typeof span === "string" ? (
              span
            ) : (
              <a key={at} href={span.href}>
                {span.text}
              </a>
            ),
          )}
        </p>
      ))}
    </section>
  );
}
