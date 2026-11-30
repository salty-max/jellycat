import { describe, expect, it } from "vitest";
import { cutNotice, describeOutcome, describeState, faultWords } from "./describe";
import { labText } from "./text";

const { en, fr } = labText;

describe("the Lab's state line", () => {
  it("words each outcome in each language, its numbers grouped as the language groups them", () => {
    expect(describeOutcome({ kind: "halted", steps: 1 }, en)).toBe("halted, 1 step");
    expect(describeOutcome({ kind: "halted", steps: 1076 }, fr)).toBe("terminé, 1\u00a0076 pas");
    expect(describeOutcome({ kind: "stopped", steps: 10_000_000 }, en)).toBe("stopped after 10,000,000 steps");
    expect(describeOutcome({ kind: "faulted", ip: 0x123, steps: 9 }, en)).toBe("faulted at $0123");
    expect(describeOutcome({ kind: "faulted", ip: 0x123, steps: 9 }, fr)).toBe("erreur à l'adresse $0123");
    expect(describeOutcome({ kind: "build-failed", diagnostics: [], status: 2 }, fr)).toBe("échec de la compilation");
    expect(describeOutcome({ kind: "trapped", fault: { kind: "trap", message: "unreachable" } }, fr)).toBe("gero.wasm s'est arrêté");
  });

  it("is empty before a run, and says the module loading, the run, or why it could not start", () => {
    expect(describeState({ kind: "none" }, fr)).toBe("");
    expect(describeState({ kind: "loading" }, fr)).toBe("chargement de gero.wasm");
    expect(describeState({ kind: "running" }, en)).toBe("running");
    expect(describeState({ kind: "no-module" }, fr)).toBe("impossible de charger gero.wasm");
  });
});

describe("the output's notes", () => {
  it("say the output was cut, in the language's units", () => {
    expect(cutNotice(en)).toBe("output cut to the last 64 KB");
    expect(cutNotice(fr)).toBe("sortie coupée aux 64 derniers Ko");
  });

  it("word the module's own faults, and leave the browser's message to be given as it is", () => {
    expect(faultWords({ kind: "trap", message: "unreachable" }, fr)).toBeNull();
    expect(faultWords({ kind: "image", status: 3 }, en)).toBe("the image would not load: module status 3");
    expect(faultWords({ kind: "reason", reason: 7 }, fr)).toBe("le module a arrêté l'exécution pour la raison 7");
  });
});
