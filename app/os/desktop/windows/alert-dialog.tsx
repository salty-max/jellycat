import { AlertDialog as Base } from "@base-ui/react/alert-dialog";
import { useRef, type ReactNode } from "react";

import { useText } from "../../../i18n/text";
import { Icon } from "../../icons/icon";
import type { IconName } from "../../icons/names";
import { desktopText } from "../text";
import "./windows.css";

export type AlertAction = {
  label: string;
  onSelect?: () => void;
  /** The button Enter presses: it has the focus and a second outline. One per dialog. */
  default?: boolean;
};

type AlertDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The message's first line, which names the dialog. */
  title: string;
  /** Further lines, dim. */
  children?: ReactNode;
  icon?: IconName;
  /**
   * The icon as a button (About's cat, `Credits`): it shows or hides what `controls` names, which the dialog's `below` holds. It looks as
   * the icon does, and shows its focus ring.
   */
  iconButton?: { label: string; expanded: boolean; controls: string; onPress: () => void };
  /** Drawn under the message and above the buttons, outside the dialog's description (About's credits). */
  below?: ReactNode;
  /** Left to right, OK alone by default. Every action closes the dialog after its `onSelect`. */
  actions?: AlertAction[];
  /** The desktop's box (a positioned element, held in state so it is set before the dialog opens), so the dialog sits over the desktop. Without it the dialog fills the page. */
  container?: HTMLElement | null;
};

/**
 * A modal alert on Base UI's AlertDialog: a 3px double border, no title bar, the icon beside the message, and the default button with
 * a second outline. Focus is trapped inside, goes to the default button, and returns to what opened it.
 */
export function AlertDialog({ open, onOpenChange, title, children, icon = "cat", iconButton, below, actions: given, container }: AlertDialogProps) {
  const t = useText(desktopText);
  const actions = given ?? [{ label: t.ok, default: true }];
  const defaultButton = useRef<HTMLButtonElement>(null);
  return (
    <Base.Root open={open} onOpenChange={onOpenChange}>
      <Base.Portal container={container}>
        <Base.Viewport className="alert-layer" data-fixed={container ? undefined : ""}>
          <Base.Popup className="alert" initialFocus={defaultButton}>
            <div className="alert-message">
              {iconButton ? (
                <button
                  type="button"
                  className="alert-icon-button"
                  aria-label={iconButton.label}
                  aria-expanded={iconButton.expanded}
                  aria-controls={iconButton.controls}
                  onClick={iconButton.onPress}
                >
                  <Icon name={icon} inverted className="alert-icon" />
                </button>
              ) : (
                <Icon name={icon} inverted className="alert-icon" />
              )}
              <div>
                <Base.Title render={<p />} className="alert-title">
                  {title}
                </Base.Title>
                {children ? <Base.Description render={<div />} className="alert-text">{children}</Base.Description> : null}
              </div>
            </div>
            {below}
            <div className="alert-actions">
              {actions.map((action, index) => (
                <Base.Close
                  key={index}
                  ref={action.default ? defaultButton : undefined}
                  className="alert-button"
                  data-default={action.default || undefined}
                  onClick={action.onSelect}
                >
                  {action.label}
                </Base.Close>
              ))}
            </div>
          </Base.Popup>
        </Base.Viewport>
      </Base.Portal>
    </Base.Root>
  );
}
