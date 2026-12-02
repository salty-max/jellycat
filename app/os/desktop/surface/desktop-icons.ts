import { commonText } from "../../../i18n/common";
import type { Locale } from "../../../i18n/locale";
import type { PixelIconName } from "../../icons/names";
import { desktopText } from "../text";

export type DesktopIcon = { id: string; label: string; icon: PixelIconName };

/** The icons on the desktop, top to bottom, as the mockup lists them, named in a language. Trash stands apart at the bottom of the column. */
export function desktopIcons(locale: Locale): readonly DesktopIcon[] {
  const t = desktopText[locale];
  const common = commonText[locale];
  return [
    { id: "hd", label: "Jelly HD", icon: "disk" },
    { id: "projects", label: common.projects, icon: "folder" },
    { id: "readme", label: common.readme, icon: "doc" },
    { id: "terminal", label: t.terminal, icon: "term" },
    { id: "lab", label: common.lab, icon: "lab" },
    { id: "contact", label: common.contact, icon: "mail" },
    { id: "sectors", label: common.sectors, icon: "sectors" },
    { id: "trash", label: t.trash, icon: "trash" },
  ];
}
