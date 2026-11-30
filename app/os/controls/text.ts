// The settings' words (docs/i18n-plan.md, 2), as the desktop's Control Panel and the phone's sheet both show them. The French follows
// the plan's glossary. The Language row's words are app/i18n/common.ts's.

import { texts } from "../../i18n/text";

export const controlsText = texts(
  {
    phosphor: "Phosphor",
    green: "Green",
    amber: "Amber",
    white: "White",
    effects: "Effects",
    scanlines: "Scanlines",
    glow: "Glow",
    flicker: "Flicker",
    /** The Sound row, and the Special menu's check item. */
    sound: "Sound",
    /** The Sound row's one checkbox. */
    on: "On",
  },
  {
    phosphor: "Phosphore",
    green: "Vert",
    amber: "Ambre",
    white: "Blanc",
    effects: "Effets",
    scanlines: "Lignes de balayage",
    glow: "Halo",
    flicker: "Scintillement",
    sound: "Son",
    on: "Activé",
  },
);
