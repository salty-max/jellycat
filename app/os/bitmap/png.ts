// Save as PNG and Copy (docs/design.md Bitmap): the drawing as a 1-bit PNG with a two-colour palette, the phosphor's paper and ink as
// on screen, built by hand with no canvas. The chunks are the signature, IHDR (bit depth 1, colour type 3: a palette), PLTE, one IDAT
// (the rows, each after its filter byte, zlib'd by CompressionStream("deflate")) and IEND, each with its CRC.

import { HEIGHT, WIDTH } from "./model";

export type Rgb = readonly [number, number, number];

/** The PNG's size: the drawing at 4x, as the surface shows it where the desktop has the room. */
export const PNG_SCALE = 4;

const SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const byte of bytes) c = CRC_TABLE[(c ^ byte) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** A chunk: its length, its type, its data and the CRC of the type and the data. */
function chunk(type: string, data: Uint8Array): Uint8Array {
  const bytes = new Uint8Array(12 + data.length);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, data.length);
  for (let index = 0; index < 4; index++) bytes[4 + index] = type.charCodeAt(index);
  bytes.set(data, 8);
  view.setUint32(8 + data.length, crc32(bytes.subarray(4, 8 + data.length)));
  return bytes;
}

async function zlib(raw: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  const stream = new ReadableStream<Uint8Array<ArrayBuffer>>({
    start(controller) {
      controller.enqueue(raw);
      controller.close();
    },
  }).pipeThrough(new CompressionStream("deflate"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** The PNG's bytes for a drawing's bits at a whole scale, paper as palette entry 0 and ink as 1, as the bits hold them. */
export async function encodePng(bits: Uint8Array, colours: { paper: Rgb; ink: Rgb }, scale = PNG_SCALE): Promise<Uint8Array<ArrayBuffer>> {
  const width = WIDTH * scale;
  const height = HEIGHT * scale;
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  // Bit depth 1, colour type 3 (a palette), deflate, the adaptive filters, no interlace.
  header.set([1, 3, 0, 0, 0], 8);
  const palette = new Uint8Array([...colours.paper, ...colours.ink]);

  // Each row of the image: its filter byte (0, none), then a bit a pixel, the leftmost the high bit.
  const rowBytes = Math.ceil(width / 8);
  const raw = new Uint8Array((rowBytes + 1) * height);
  for (let y = 0; y < height; y++) {
    const source = Math.floor(y / scale) * WIDTH;
    const row = y * (rowBytes + 1) + 1;
    for (let x = 0; x < width; x++) if (bits[source + Math.floor(x / scale)]) raw[row + (x >> 3)]! |= 0x80 >> (x & 7);
  }

  const parts = [new Uint8Array(SIGNATURE), chunk("IHDR", header), chunk("PLTE", palette), chunk("IDAT", await zlib(raw)), chunk("IEND", new Uint8Array(0))];
  const png = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let at = 0;
  for (const part of parts) {
    png.set(part, at);
    at += part.length;
  }
  return png;
}

/** A colour as the browser computes it (`rgb(51, 255, 102)`) or as app.css writes it (`#33ff66`); black for anything else. */
export function parseColour(text: string): Rgb {
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(text.trim());
  if (hex) return [parseInt(hex[1]!, 16), parseInt(hex[2]!, 16), parseInt(hex[3]!, 16)];
  const rgb = /^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i.exec(text.trim());
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
  return [0, 0, 0];
}
