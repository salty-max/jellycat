// @vitest-environment node
import sharp from "sharp";
import { expect, test } from "vitest";
import { Drawing, HEIGHT, WIDTH } from "./model";
import { encodePng, parseColour, PNG_SCALE } from "./png";

// The PNG Save as PNG downloads and Copy puts on the clipboard: decoded by sharp, pixel for pixel at 4x, in the palette's two colours.

const GREEN = { paper: [0x33, 0xff, 0x66], ink: [0x03, 0x12, 0x08] } as const;

function sample(): Drawing {
  const drawing = new Drawing();
  drawing.begin();
  drawing.preview("box", { x: 6, y: 6 }, { x: 58, y: 40 }, "ink");
  drawing.commit();
  drawing.fill({ x: 30, y: 20 }, "checks");
  drawing.begin();
  drawing.preview("line", { x: 0, y: 95 }, { x: 127, y: 50 }, "ink");
  drawing.commit();
  drawing.begin();
  drawing.pencil({ x: 127, y: 0 }, { x: 127, y: 0 }, "ink");
  drawing.commit();
  return drawing;
}

test("is a 512x384 PNG of one bit a pixel and a palette of two, read back pixel for pixel", async () => {
  const drawing = sample();
  const png = await encodePng(drawing.bits, GREEN);
  expect([...png.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  // IHDR: 512 by 384, bit depth 1, colour type 3.
  expect(new TextDecoder().decode(png.subarray(12, 16))).toBe("IHDR");
  const header = new DataView(png.buffer, 16, 13);
  expect([header.getUint32(0), header.getUint32(4), header.getUint8(8), header.getUint8(9)]).toEqual([512, 384, 1, 3]);

  const image = sharp(Buffer.from(png));
  const meta = await image.metadata();
  expect([meta.width, meta.height, meta.format]).toEqual([WIDTH * PNG_SCALE, HEIGHT * PNG_SCALE, "png"]);
  const { data, info } = await image.removeAlpha().raw().toBuffer({ resolveWithObject: true });
  expect(info.channels).toBe(3);
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const at = (y * info.width + x) * 3;
      const want = drawing.at(Math.floor(x / PNG_SCALE), Math.floor(y / PNG_SCALE)) ? GREEN.ink : GREEN.paper;
      if (data[at] !== want[0] || data[at + 1] !== want[1] || data[at + 2] !== want[2]) throw new Error(`pixel ${x},${y}: ${data[at]},${data[at + 1]},${data[at + 2]}`);
    }
  }
});

test("of an empty drawing is paper all over, and small", async () => {
  const png = await encodePng(new Drawing().bits, { paper: [0xff, 0xb0, 0x00], ink: [0x14, 0x0b, 0x00] });
  const stats = await sharp(Buffer.from(png)).removeAlpha().stats();
  expect(stats.channels.map((channel) => [channel.min, channel.max])).toEqual([
    [0xff, 0xff],
    [0xb0, 0xb0],
    [0x00, 0x00],
  ]);
  expect(png.length).toBeLessThan(1000);
});

test("reads a colour as the browser computes it or as app.css writes it", () => {
  expect(parseColour("rgb(51, 255, 102)")).toEqual([51, 255, 102]);
  expect(parseColour("rgba(3, 18, 8, 1)")).toEqual([3, 18, 8]);
  expect(parseColour(" #E8EEF8 ")).toEqual([0xe8, 0xee, 0xf8]);
  expect(parseColour("oklch(0.5 0.1 120)")).toEqual([0, 0, 0]);
});
