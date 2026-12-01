import { Menu } from "@base-ui/react/menu";
import { Fragment, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type Ref } from "react";
import { useText } from "../../i18n/text";
import type { Printed, Program } from "../../lab/run";
import type { LabState } from "../../lab/use-gero";
import { Glyph } from "../icons/icon";
import "../desktop/apps/apps.css";
import "../desktop/menubar/menubar.css";
import { cutNotice, describeState, faultWords } from "./describe";
import { programFile } from "./programs";
import { labText, type LabWords } from "./text";
import "./lab.css";

export type LabStatus = "idle" | "loading" | "running";

export type LabViewProps = {
  /** The pinned gero version, on the right of the info line. */
  version: string;
  /** Every program, `null` until they are fetched. */
  programs: readonly Program[] | null;
  /** The picked program, `null` while there is none to show (the programs are not there yet). */
  program: Program | null;
  text: string;
  onText: (text: string) => void;
  onPick: (name: string) => void;
  status: LabStatus;
  /** The line at the right of `Output`: how the run is going or ended, or why it could not start. */
  state: LabState;
  /** The programs could not be fetched: the state line says so until a run's state replaces it. */
  programsFailed?: boolean;
  output: Printed;
  onRun: () => void;
  onStop: () => void;
  onReset: () => void;
  /** Gives the window's own element, which takes the focus (Enter runs from it). */
  onRoot?: (element: HTMLDivElement | null) => void;
  /** The Run/Stop button, so the window can give it the focus when a run starts. */
  actionRef?: Ref<HTMLButtonElement>;
};

/**
 * The pane's text: the cut notice on a first line of its own, what the program printed or the build's diagnostics (gero's words, in
 * English), then, when gero.wasm stopped or a build failed with no diagnostics, a last line saying so.
 */
function OutputText({ output, state, t }: { output: Printed; state: LabState; t: LabWords }) {
  const outcome = state.kind === "ended" ? state.outcome : null;
  const fault = outcome?.kind === "trapped" ? outcome.fault : null;
  const words = fault && faultWords(fault, t);
  const after =
    fault && fault.kind === "trap" ? (
      <>
        {`${t.trapLead} `}
        <span lang="en">{fault.message}</span>
      </>
    ) : fault ? (
      `${t.trapLead} ${words}`
    ) : outcome?.kind === "build-failed" && outcome.diagnostics.length === 0 ? (
      t.buildStatus(outcome.status)
    ) : null;
  return (
    <div className="app-lab-out-text">
      {output.cut ? `${cutNotice(t)}\n` : null}
      {output.text ? <span lang="en">{output.text}</span> : null}
      {after ? (
        <>
          {output.text ? "\n" : null}
          {after}
        </>
      ) : null}
    </div>
  );
}

/** Gero's programs first, a separator, then the assembly ones, each in the order the manifest lists them. */
function menuGroups(programs: readonly Program[]) {
  return [programs.filter((program) => program.lang === "gr"), programs.filter((program) => program.lang === "gas")].filter((group) => group.length > 0);
}

/**
 * The Lab's window, drawn from its props: the info line (the file the editor holds, the gero version), the picker, Reset and Run (Stop
 * while it runs), the editor, and the output with the run's state. `LabWindow` holds the state; stories draw the states from props.
 */
export function LabView({ version, programs, program, text, onText, onPick, status, state, programsFailed = false, output, onRun, onStop, onReset, onRoot, actionRef }: LabViewProps) {
  const t = useText(labText);
  const outputId = useId();
  const log = useRef<HTMLDivElement>(null);
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const busy = status !== "idle";
  const line = state.kind === "none" && programs === null && programsFailed ? t.noPrograms : describeState(state, t);

  // The pane keeps its end in view, as the program prints.
  useLayoutEffect(() => {
    const element = log.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [output]);

  const setRoot = (element: HTMLDivElement | null) => {
    setContainer(element);
    onRoot?.(element);
  };

  // Ctrl+Enter (⌘+Enter) runs from the editor; Tab is left alone, so it leaves the editor as it leaves every field.
  const onEditorKey = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      if (!busy) onRun();
    }
  };
  // Enter on the window itself (it has the focus when it opens) runs, as Enter is the Info window's Open Readme.
  const onRootKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Enter" || event.target !== event.currentTarget) return;
    event.preventDefault();
    if (!busy) onRun();
  };

  const loaded = programs !== null;
  const file = program ? programFile(program) : "-";

  return (
    <div ref={setRoot} className="app-pane app-lab" tabIndex={-1} onKeyDown={onRootKey}>
      <div className="app-info">
        <span>{program?.entry ?? "-"}</span>
        <span>{`gero ${version}`}</span>
      </div>
      <div className="app-lab-body">
        <div className="app-lab-row">
          <Menu.Root modal={false}>
            <Menu.Trigger className="app-button app-lab-pick" disabled={!loaded}>
              <span>{file}</span>
              <Glyph name="down" />
            </Menu.Trigger>
            <Menu.Portal container={container}>
              <Menu.Positioner className="menubar-positioner" align="start" sideOffset={2}>
                <Menu.Popup className="menubar-popup app-lab-menu">
                  <Menu.RadioGroup value={program?.name ?? ""} onValueChange={(value) => onPick(value as string)}>
                    {menuGroups(programs ?? []).map((group, index) => (
                      <Fragment key={group[0].lang}>
                        {index > 0 && <Menu.Separator className="menubar-separator" />}
                        {group.map((each) => (
                          <Menu.RadioItem key={each.name} value={each.name} className="menubar-item" closeOnClick>
                            {each.name === program?.name ? <span aria-hidden="true" className="menubar-mark" /> : null}
                            {programFile(each)}
                          </Menu.RadioItem>
                        ))}
                      </Fragment>
                    ))}
                  </Menu.RadioGroup>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.Root>
          <span className="app-lab-gap" />
          <button type="button" className="app-button" onClick={onReset} disabled={!program}>
            {t.reset}
          </button>
          <button ref={actionRef} type="button" className="app-button" data-default="" onClick={busy ? onStop : onRun}>
            {busy ? t.stop : t.run}
          </button>
        </div>
        <textarea
          className="app-lab-editor app-lab-scroll"
          aria-label={t.program}
          value={text}
          readOnly={!program}
          spellCheck={false}
          autoCorrect="off"
          autoCapitalize="off"
          wrap="off"
          onChange={(event) => onText(event.target.value)}
          onKeyDown={onEditorKey}
        />
        <div className="app-lab-ohead">
          <span id={outputId} className="app-dim">
            {t.output}
          </span>
          <span className="app-lab-state app-dim">
            {/* The state is announced once it has settled; while it changes (loading, running) it is only drawn. */}
            {/* A run that failed for a reason of the module's own says it in the module's words, English on both pages. */}
            <span role="status">{busy ? "" : state.kind === "error" ? <span lang="en">{line}</span> : line}</span>
            {busy ? <span aria-hidden="true">{line}</span> : null}
          </span>
        </div>
        <div ref={log} role="log" aria-labelledby={outputId} aria-live="off" tabIndex={0} className="app-lab-out app-lab-scroll">
          <OutputText output={output} state={state} t={t} />
        </div>
      </div>
    </div>
  );
}
