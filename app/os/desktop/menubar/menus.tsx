import { Menu } from "@base-ui/react/menu";
import { Menubar } from "@base-ui/react/menubar";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "../../icons/icon";
import { closeAllWindows } from "./actions";
import { trackFocus } from "./edit";
import "./menubar.css";
import { AboutDialog, ShutDownDialog } from "./system-dialogs";
import { OS_NAME } from "../../../core/site";
import { commonText } from "../../../i18n/common";
import { useLocale } from "../../../i18n/locale";
import { useText } from "../../../i18n/text";
import { playCue } from "../../sound/sound";
import { desktopText } from "../text";
import { useMenuIds, useMenus, type Entry, type Host } from "./use-menus";

function Items({ entries }: { entries: readonly Entry[] }) {
  return entries.map((entry, index) => {
    switch (entry.type) {
      case "separator":
        return <Menu.Separator key={index} className="menubar-separator" />;
      case "item":
        return (
          <Menu.Item key={index} className="menubar-item" disabled={entry.disabled} onClick={entry.onSelect}>
            {entry.label}
          </Menu.Item>
        );
      case "check":
        return (
          <Menu.CheckboxItem key={index} className="menubar-item" checked={entry.checked} onCheckedChange={entry.onToggle} closeOnClick>
            {entry.checked ? <span aria-hidden="true" className="menubar-mark" /> : null}
            {entry.label}
          </Menu.CheckboxItem>
        );
      case "radio":
        return (
          <Menu.RadioGroup key={index} value={entry.value} onValueChange={(value) => entry.onChange(value as string)}>
            {entry.options.map((option) => (
              <Menu.RadioItem key={option.value} value={option.value} className="menubar-item" disabled={entry.disabled} closeOnClick lang={option.lang}>
                {entry.value === option.value ? <span aria-hidden="true" className="menubar-mark" /> : null}
                {option.label}
              </Menu.RadioItem>
            ))}
          </Menu.RadioGroup>
        );
    }
  });
}

/** The drop-down's lines. It reads the stores, so it lives inside the popup: a closed menu follows nothing. */
function Entries({ id, host }: { id: string; host: Host }) {
  const { cat, menus } = useMenus(host);
  const def = id === cat.id ? cat : menus.find((each) => each.id === id);
  return def ? <Items entries={def.entries} /> : null;
}

function MenuView({
  id,
  label,
  host,
  container,
  trigger,
  end = false,
  onClosed,
}: {
  id: string;
  label: string;
  host: Host;
  container?: HTMLElement | null;
  trigger?: (open: boolean) => ReactNode;
  /** At the bar's right, before the clock. */
  end?: boolean;
  onClosed: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Menu.Root onOpenChange={setOpen} onOpenChangeComplete={(isOpen) => !isOpen && onClosed()}>
      <Menu.Trigger className={end ? "menubar-trigger menubar-trigger-end" : "menubar-trigger"} aria-label={trigger ? label : undefined}>
        {trigger ? trigger(open) : label}
      </Menu.Trigger>
      <Menu.Portal container={container}>
        <Menu.Positioner className="menubar-positioner" align="start" sideOffset={0} alignOffset={0}>
          <Menu.Popup className="menubar-popup">
            <Entries id={id} host={host} />
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

export type SystemMenusProps = {
  /** Where the drop-downs are drawn: a positioned box, held in state so it is set before one opens. */
  container?: HTMLElement | null;
  /** Where the dialogs are drawn (the desktop's box, below the bar). */
  dialogContainer?: HTMLElement | null;
  /** Restart: every window closes, then the host shows the boot screen again. */
  onRestart?: () => void;
  /** Shut Down, once confirmed: every window closes, then the host shows the shut-down screen. */
  onShutDown?: () => void;
};

/**
 * The menu bar's menus and the dialogs they open (About, Shut Down): the cat menu, then the menus of what is in front (File, and Edit,
 * View, Special and Window where they can act: `menuIds`), and the language at the right.
 */
export function SystemMenus({ container, dialogContainer, onRestart, onShutDown }: SystemMenusProps) {
  const code = useLocale().toUpperCase();
  const t = useText(commonText);
  const words = useText(desktopText);
  const ids = useMenuIds();
  const [dialog, setDialog] = useState<"about" | "shutdown" | null>(null);
  // Where the focus was in each window, for Edit's Select All.
  useEffect(() => trackFocus(), []);
  // What an item asks to happen once its menu has closed: closing hands the focus back to the menu's trigger, and doing that after a
  // dialog or a field took it would leave Enter with nothing to press, or a field's selection hidden.
  const pending = useRef<(() => void) | null>(null);
  const flush = () => {
    const run = pending.current;
    pending.current = null;
    run?.();
  };
  const host: Host = {
    about: () => (pending.current = () => setDialog("about")),
    shutDown: () => (pending.current = () => setDialog("shutdown")),
    later: (run) => (pending.current = run),
    restart: () => {
      playCue("up");
      closeAllWindows();
      onRestart?.();
    },
  };
  return (
    <>
      <Menubar modal={false} className="menubar-bar">
        <MenuView
          id="cat"
          label={OS_NAME}
          host={host}
          container={container}
          onClosed={flush}
          trigger={(open) => <Icon name="cat" inverted={!open} className="menubar-cat" />}
        />
        {ids.map((id) => (
          <MenuView key={id} id={id} label={words[id]} host={host} container={container} onClosed={flush} />
        ))}
        <MenuView id="language" label={t.languageMenu(code)} host={host} container={container} onClosed={flush} trigger={() => code} end />
      </Menubar>
      <AboutDialog open={dialog === "about"} onOpenChange={(open) => !open && setDialog(null)} container={dialogContainer} />
      <ShutDownDialog
        open={dialog === "shutdown"}
        onOpenChange={(open) => !open && setDialog(null)}
        container={dialogContainer}
        onShutDown={() => {
          playCue("down");
          closeAllWindows();
          onShutDown?.();
        }}
      />
    </>
  );
}
