// The Lab's state line and output notes, worded from the run's data (app/lab/run.ts, app/lab/use-gero.ts) in the page's language. Here
// and not in text.ts, which the desktop's chunk loads for `could not load the Lab`: this one needs the runner, which only the Lab's chunk
// carries.

import { address, OUTPUT_CAP, type Fault, type RunOutcome } from "../../lab/run";
import type { LabState } from "../../lab/use-gero";
import type { LabWords } from "./text";

/** How a run ended, in words: `halted, 1,076 steps`, `stopped after 10,000,000 steps`, `faulted at $0123`. */
export function describeOutcome(outcome: RunOutcome, t: LabWords): string {
  switch (outcome.kind) {
    case "halted":
      return t.halted(outcome.steps);
    case "stopped":
      return t.stopped(outcome.steps);
    case "faulted":
      return t.faulted(address(outcome.ip));
    case "build-failed":
      return t.buildFailed;
    case "trapped":
      return t.trapped;
  }
}

/** The state line: empty before a run, then the module loading, the program running, how the run ended, or why it could not start. */
export function describeState(state: LabState, t: LabWords): string {
  switch (state.kind) {
    case "none":
      return "";
    case "loading":
      return t.loading;
    case "running":
      return t.running;
    case "ended":
      return describeOutcome(state.outcome, t);
    case "no-module":
      return t.noModule;
    case "error":
      return state.message;
  }
}

/** Why gero.wasm stopped, after `trapLead`, when the words are ours; `null` for the browser's message, which the window gives as it is. */
export function faultWords(fault: Fault, t: LabWords): string | null {
  switch (fault.kind) {
    case "trap":
      return null;
    case "image":
      return t.imageRefused(fault.status);
    case "reason":
      return t.unknownReason(fault.reason);
  }
}

/** The output's cut notice, for the cap the runner keeps. */
export const cutNotice = (t: LabWords) => t.cut(OUTPUT_CAP / 1024);
