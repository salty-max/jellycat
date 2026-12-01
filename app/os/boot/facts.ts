import { HOME, sortedChildren, type FsNode } from "../../core/fs";
import { FOLDERS, PROJECTS } from "../../core/projects";
import { OS_NAME, OS_VERSION } from "../../core/site";
import { commonText, folderName } from "../../i18n/common";
import { formatDate, formatNumber } from "../../i18n/format";
import type { Locale } from "../../i18n/locale";
import { GERO_VERSION } from "../../lab/gero";
import { bootText } from "./text";

// What the boot's log says, and where each line comes from (docs/boot-plan.md, The words). Nothing here is invented: a line is the
// visitor's own machine, read once when the boot starts, or one of the OS's own facts, and a value the machine doesn't give is `-`.
// No line says OK or passed, since nothing is tested.

/** What the browser reports about this machine; `undefined` where it reports nothing (Firefox and Safari have no `deviceMemory`). */
export type Machine = {
  /** `navigator.deviceMemory`: gigabytes, rounded down to a power of two and capped by the browser, so a floor and not a measure. */
  memory?: number;
  /** `navigator.hardwareConcurrency`: logical processors, which some browsers lower or cap, so a floor too. */
  processors?: number;
  /** The screen's size in CSS pixels. */
  width?: number;
  height?: number;
  now: Date;
};

/** The browser's own values, as they are now. */
export function readMachine(): Machine {
  const nav = navigator as Navigator & { deviceMemory?: number };
  return {
    memory: nav.deviceMemory,
    processors: nav.hardwareConcurrency,
    width: screen.width,
    height: screen.height,
    now: new Date(),
  };
}

/** The labels' column: each is padded to it (the boot's log and `dmesg`), and each fits in 11. */
export const LABEL_WIDTH = 12;

/** One line of the log under the banner: a label, and its value, or `null` for the file system's count, which ticks up as it is walked. */
export type Fact = { label: string; value: string | null };

/** `Jelly-OS 1.0 tty1`: the shell's login banner (`banner()` in app/core/shell.ts, which a test keeps equal; the shell is not loaded for it). */
export const BANNER = `${OS_NAME} ${OS_VERSION} tty1`;

/** The log's facts in a language: its labels, and its values with their units and numbers as the language writes them. */
export function bootFacts(machine: Machine, locale: Locale): Fact[] {
  const t = bootText[locale];
  const common = commonText[locale];
  const number = (value: number) => formatNumber(value, locale);
  const { width, height, memory, processors } = machine;
  const count = (folder: (typeof FOLDERS)[number]) => PROJECTS.filter((p) => p.folder === folder).length;
  return [
    { label: t.memory, value: !memory ? "-" : memory >= 1 ? t.atLeastGb(number(memory)) : t.atLeastMb(number(Math.round(memory * 1024))) },
    { label: t.processors, value: processors ? t.atLeast(number(processors)) : "-" },
    { label: t.screen, value: width && height ? `${width} x ${height}` : "-" },
    // The shell's `date`: `Thu Nov 26 2026 23:55:22`, `jeu. 26 nov. 2026 23:55:22`.
    { label: t.clock, value: formatDate(machine.now, locale) },
    { label: "Jelly HD", value: null },
    // The folders as the desktop names them, in lower case as the shell's directories are: `web 4, addons 11, moteurs 1, outils 3`.
    {
      label: common.projects,
      value: t.projectsLine(number(PROJECTS.length), FOLDERS.map((folder) => `${folderName(folder, locale).toLowerCase()} ${number(count(folder))}`).join(", ")),
    },
    { label: common.lab, value: `gero ${GERO_VERSION}` },
  ];
}

/**
 * The file system walked node by node, as `app/core/fs.ts` builds it: the running totals of files and directories after each node,
 * the last being the whole tree (21 files and 25 directories at the time of writing; the test computes them from the same tree).
 */
export function fsWalk(root: FsNode = HOME): [files: number, directories: number][] {
  const totals: [number, number][] = [];
  let files = 0;
  let directories = 0;
  const visit = (node: FsNode) => {
    if (node.kind === "dir") {
      directories++;
      totals.push([files, directories]);
      sortedChildren(node).forEach(visit);
    } else {
      files++;
      totals.push([files, directories]);
    }
  };
  visit(root);
  return totals;
}

/** The count as the log prints it. */
export const walkText = ([files, directories]: readonly [number, number], locale: Locale) =>
  bootText[locale].walk(formatNumber(files, locale), formatNumber(directories, locale));
