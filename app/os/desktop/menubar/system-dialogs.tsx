import { useEffect, useId, useState } from "react";
import { BUILD, creditName } from "../../../core/build";
import { OS_NAME, OS_VERSION } from "../../../core/site";
import { STUDIO_NAME } from "../../../core/studio";
import { commonText } from "../../../i18n/common";
import { useText } from "../../../i18n/text";
import { playCue } from "../../sound/sound";
import { desktopText } from "../text";
import { AlertDialog } from "../windows/alert-dialog";

type DialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  container?: HTMLElement | null;
};

/** The alert's beep, as a dialog appears (it opens on a menu pick, so a click or a key has come first). */
function useBeep(open: boolean) {
  useEffect(() => {
    if (open) playCue("alert");
  }, [open]);
}

/**
 * About: the OS's name and version, and the studio's name. Its cat is a button, `Credits`, that shows under them what the visitor's
 * browser runs, with each version and licence (app/core/build.ts, read at build), and hides it again; the dialog grows, OK stays the
 * default button, and the focus stays on the cat. About opens with them hidden every time.
 */
export function AboutDialog(props: DialogProps) {
  useBeep(props.open);
  const t = useText(desktopText);
  const common = useText(commonText);
  const id = useId();
  const [credits, setCredits] = useState(false);
  if (!props.open && credits) setCredits(false);
  return (
    <AlertDialog
      {...props}
      title={`${OS_NAME} ${OS_VERSION}`}
      iconButton={{ label: t.credits, expanded: credits, controls: id, onPress: () => setCredits((shown) => !shown) }}
      below={
        <div id={id} hidden={!credits} className="alert-credits">
          <p className="alert-credits-head">{common.builtWith}</p>
          <dl>
            {BUILD.credits.map((credit) => (
              <div key={credit.name}>
                <dt>{creditName(credit)}</dt>
                <dd>{credit.licence}</dd>
              </div>
            ))}
          </dl>
        </div>
      }
    >
      {STUDIO_NAME}
    </AlertDialog>
  );
}

/** Shut Down... asks first; Shut Down is the default button, Cancel closes. */
export function ShutDownDialog({ onShutDown, ...props }: DialogProps & { onShutDown: () => void }) {
  useBeep(props.open);
  const t = useText(desktopText);
  return (
    <AlertDialog
      {...props}
      title={t.shutDownQuestion(OS_NAME)}
      actions={[{ label: t.cancel }, { label: t.shutDownButton, default: true, onSelect: onShutDown }]}
    />
  );
}
