import { useEffect } from "react";
import { useText } from "../../i18n/text";
import type { FullScreenApi, FullScreenSlot, FullScreenView } from "./full-screen";
import { KeyBar } from "./key-bar";
import { shellUiText } from "./text";

/** Stands where the host's full-screen view goes until it plugs one in: `browse` (D2). */
export function Placeholder({ api }: { api: FullScreenApi }) {
  const t = useText(shellUiText);
  useEffect(() => api.onKey((key) => (key === "q" || key === "Escape" ? (api.close(), true) : false)), [api]);
  return (
    <div className="sh-full">
      <div className="sh-pane sh-pager">
        <span className="sh-pt sh-pt-path">browse</span>
        <p className="sh-placeholder">{t.placeholder}</p>
      </div>
      <KeyBar keys={[{ key: "q", label: t.quit, send: "q" }]} onKey={(key) => key === "q" && api.close()} />
    </div>
  );
}

/** The host's view for a full-screen effect, or the placeholder when the host has none. */
export function Slot({ view, api, render }: { view: FullScreenView; api: FullScreenApi; render: FullScreenSlot | undefined }) {
  return render?.(view, api) ?? <Placeholder api={api} />;
}
