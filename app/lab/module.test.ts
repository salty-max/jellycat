// @vitest-environment node
// The two calls Sectors adds to the binding, peek and poke, against the real module (.cache/gero, fetched by Vitest's globalSetup).
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { beforeAll, describe, expect, test } from "vitest";
import { GERO_ASSETS } from "./gero";
import { GeroModule, ModuleError, Status, StepReason } from "./module";

let wasm: Uint8Array<ArrayBuffer>;
beforeAll(async () => {
  wasm = new Uint8Array(await readFile(join(import.meta.dirname, "..", "..", ".cache", "gero", GERO_ASSETS.wasm.file)));
});

/** A VM holding a Gero program, not yet stepped. */
async function vm(text: string) {
  const module = await GeroModule.instantiate(wasm);
  module.putFiles([{ name: "main.gr", text }]);
  const built = module.build("main.gr", "gr");
  expect(built.status).toBe(Status.ok);
  const handle = module.vmCreate();
  expect(module.vmLoad(handle, built.payload!).status).toBe(Status.ok);
  return { module, handle };
}

const IO = "@addr $FE00\n@volatile\nlet input: u8\n\n@addr $8000\n@volatile\nlet output: u8\n\n";

describe("peek and poke", () => {
  test("a program reads what the host poked, and the host peeks what it wrote", async () => {
    const { module, handle } = await vm(`${IO}def main()\n  output = input + 1\nend\n`);
    module.vmPoke(handle, 0xfe00, new Uint8Array([41]));
    expect(module.vmStep(handle, 10_000).reason).toBe(StepReason.halted);
    expect([...module.vmPeek(handle, 0x8000, 1)]).toEqual([42]);
  });

  test("read back what was written, many bytes at a time, at the top of the address space too", async () => {
    const { module, handle } = await vm("def main()\nend\n");
    const bytes = Uint8Array.from({ length: 1120 }, (_, i) => i & 0xff);
    module.vmPoke(handle, 0x8000, bytes);
    expect(module.vmPeek(handle, 0x8000, 1120)).toEqual(bytes);
    module.vmPoke(handle, 0xfffe, new Uint8Array([7, 8]));
    expect([...module.vmPeek(handle, 0xfffe, 2)]).toEqual([7, 8]);
    expect(module.vmPeek(handle, 0x8000, 0)).toHaveLength(0);
  });

  test("poking nothing writes nothing", async () => {
    const { module, handle } = await vm("def main()\nend\n");
    module.vmPoke(handle, 0x8000, new Uint8Array([9]));
    module.vmPoke(handle, 0x8000, new Uint8Array(0));
    expect([...module.vmPeek(handle, 0x8000, 1)]).toEqual([9]);
  });

  test("a turn's pokes don't fill the arena once it is reset between turns", async () => {
    const { module, handle } = await vm("def main()\nend\n");
    const screen = new Uint8Array(4096);
    for (let turn = 0; turn < 10_000; turn++) {
      module.reset();
      module.vmPoke(handle, 0x8000, screen);
    }
    expect(module.vmPeek(handle, 0x8000, 4)).toHaveLength(4);
  });

  test("throw a ModuleError for a handle that isn't a VM's", async () => {
    const { module, handle } = await vm("def main()\nend\n");
    module.vmDestroy(handle);
    expect(() => module.vmPeek(handle, 0x8000, 1)).toThrow(ModuleError);
    expect(() => module.vmPoke(handle, 0x8000, new Uint8Array([1]))).toThrow(ModuleError);
  });
});
