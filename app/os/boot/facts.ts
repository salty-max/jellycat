import { HOME, sortedChildren, type FsNode } from "../../core/fs";
import { FOLDERS, PROJECTS } from "../../core/projects";
import { OS_NAME, OS_VERSION } from "../../core/site";
import { GERO_VERSION } from "../../lab/gero";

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

/** One line of the log under the banner: a label, and its value, or `null` for the file system's count, which ticks up as it is walked. */
export type Fact = { label: string; value: string | null };

/** `Jelly-OS 1.0 tty1`: the shell's login banner (`banner()` in app/core/shell.ts, which a test keeps equal; the shell is not loaded for it). */
export const BANNER = `${OS_NAME} ${OS_VERSION} tty1`;

const floor = (value: number | undefined, unit: string) => (value ? `at least ${value} ${unit}`.trim() : "-");

function memory(gigabytes: number | undefined): string {
  if (!gigabytes) return "-";
  return gigabytes >= 1 ? `at least ${gigabytes} GB` : `at least ${Math.round(gigabytes * 1024)} MB`;
}

export function bootFacts(machine: Machine): Fact[] {
  const { width, height } = machine;
  return [
    { label: "Memory", value: memory(machine.memory) },
    { label: "Processors", value: floor(machine.processors, "") },
    { label: "Screen", value: width && height ? `${width} x ${height}` : "-" },
    // The shell's `date`: `Thu Nov 26 2026 23:55:22`.
    { label: "Clock", value: machine.now.toString().slice(0, 24) },
    { label: "Jelly HD", value: null },
    { label: "Projects", value: `${PROJECTS.length}: ${FOLDERS.map((folder) => `${folder} ${PROJECTS.filter((p) => p.folder === folder).length}`).join(", ")}` },
    { label: "Lab", value: `gero ${GERO_VERSION}` },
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
export const walkText = ([files, directories]: readonly [number, number]) => `files ${files}, directories ${directories}`;
