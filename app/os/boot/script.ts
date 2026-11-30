import { DEFAULT_LOCALE, type Locale } from "../../i18n/locale";
import { BANNER, walkText, type Fact } from "./facts";
import { bootText } from "./text";

// The log as a script of events at times (ms from the log's start), so any frame is a pure function of the time (frame.ts).
// The timings are the mockup's (mockups/boot.html, sequence A at its standard length).

/** A run of the log's text: `dim` ones are the labels and the last line. */
export type Span = { text: string; dim: boolean };

type LogEvent = { at: number; text: string; dim: boolean } | { at: number; walk: string };

export type LogScript = {
  events: readonly LogEvent[];
  /** How long the log runs. */
  duration: number;
  /** When `Starting up` is printed: where the beep goes. */
  beep: number;
  /** When the last event happens: the cursor blinks after it. */
  last: number;
};

const CHAR_MS = 16;
const AFTER_BANNER_MS = 110;
const LABEL_MS = 80;
const VALUE_MS = 70;
const WALK_STEP_MS = 6;
const END_MS = 450;
const LABEL_WIDTH = 12;

/** The log's events, in the facts' language: the walk's count and the last line are said in it too. */
export function logScript(facts: readonly Fact[], walk: readonly (readonly [number, number])[], locale: Locale = DEFAULT_LOCALE): LogScript {
  const events: LogEvent[] = [];
  let at = 0;
  const put = (text: string, dim = false) => events.push({ at: Math.round(at), text, dim });
  for (const char of BANNER) {
    put(char);
    at += CHAR_MS;
  }
  put("\n\n");
  at += AFTER_BANNER_MS;
  for (const { label, value } of facts) {
    put(label.padEnd(LABEL_WIDTH), true);
    at += LABEL_MS;
    if (value === null) {
      for (const totals of walk) {
        events.push({ at: Math.round(at), walk: walkText(totals, locale) });
        at += WALK_STEP_MS;
      }
      put("\n");
    } else put(`${value}\n`);
    at += VALUE_MS;
  }
  put("\n");
  put(bootText[locale].startingUp, true);
  const beep = Math.round(at);
  const last = beep;
  at += END_MS;
  return { events, duration: Math.round(at), beep, last };
}

/** The spans the log shows `u` ms into it: one block's inline text, a walk event rewriting the count where the last one stood. */
export function logSpans(script: LogScript, u: number): Span[] {
  const spans: (Span & { walk?: boolean })[] = [];
  for (const event of script.events) {
    if (event.at > u) break;
    const tail = spans[spans.length - 1];
    if ("walk" in event) {
      if (tail?.walk) tail.text = event.walk;
      else spans.push({ text: event.walk, dim: false, walk: true });
    } else if (tail && !tail.walk && tail.dim === event.dim) tail.text += event.text;
    else spans.push({ text: event.text, dim: event.dim });
  }
  return spans.map(({ text, dim }) => ({ text, dim }));
}
