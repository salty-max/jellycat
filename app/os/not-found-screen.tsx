import { useText } from "../i18n/text";
import { screenText } from "./screen-text";

/** What the screen shows at an address with no page. */
export function NotFoundScreen() {
  const t = useText(screenText);
  return (
    <div className="flex size-full flex-col items-center justify-center gap-2 px-6 text-center text-2xl">
      <h1 className="m-0 text-4xl font-normal">404</h1>
      <p className="m-0 text-phosphor-dim">{t.notFound}</p>
      <a className="text-phosphor underline" href="/">
        {t.home}
      </a>
    </div>
  );
}
