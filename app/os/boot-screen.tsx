import { OS_NAME, OS_VERSION } from "../core/site";
import { useText } from "../i18n/text";
import { bootText } from "./boot/text";
import { playCue } from "./sound/sound";

/**
 * What the tube shows while Jelly-OS starts: nothing. The page's first paint is the dark tube, and the boot animation (app/os/boot/)
 * or the desktop follows. The name and the line are in the page for readers, crawlers and the page's `h1`, visually hidden: text that
 * is really not painted, so it is never the largest contentful paint (docs/boot-plan.md).
 */
export function BootScreen() {
  const t = useText(bootText);
  return (
    <div className="sr-only">
      {/* One string: two expressions would prerender as separate text nodes, and e2e/smoke.spec.ts looks for the whole name. */}
      <h1>{`${OS_NAME} ${OS_VERSION}`}</h1>
      <p>{t.startingUp}</p>
    </div>
  );
}

/**
 * The screen after Shut Down. A click, Enter or Space restarts (the button takes focus on mount) with the rising tone, as the menu's
 * Restart does (with sound on); the parent supplies `onRestart`.
 */
export function ShutDownScreen({ onRestart }: { onRestart: () => void }) {
  const t = useText(bootText);
  return (
    <button type="button" autoFocus onClick={() => {
        playCue("up");
        onRestart();
      }}
      className="flex size-full cursor-default flex-col items-center justify-center gap-1.5 text-lg leading-[1.1]">
      <span>{t.shutDown(OS_NAME)}</span>
      <span className="text-phosphor-dim">{t.clickToRestart}</span>
    </button>
  );
}
