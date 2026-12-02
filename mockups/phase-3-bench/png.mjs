import { chromium } from "@playwright/test";
import { pathToFileURL } from "node:url";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();
await page.goto(pathToFileURL(new URL("./bench.html", import.meta.url).pathname).href);
const out = await page.evaluate(async () => {
  // A 1-bit palette PNG of a W x H bitmap at scale S, with no canvas: chunks by hand, the pixels zlib'd by CompressionStream("deflate").
  const W = 128, H = 96, S = 4, w = W * S, h = H * S;
  const bits = new Uint8Array(W * H); for (let i = 0; i < bits.length; i++) bits[i] = (i * 7919) % 3 === 0 ? 1 : 0;
  const t0 = performance.now();
  const crcT = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const b = new Uint8Array(12 + data.length), dv = new DataView(b.buffer); dv.setUint32(0, data.length); for (let i = 0; i < 4; i++) b[4 + i] = type.charCodeAt(i); b.set(data, 8); dv.setUint32(8 + data.length, crc(b.subarray(4, 8 + data.length))); return b; };
  const ihdr = new Uint8Array(13), dv = new DataView(ihdr.buffer); dv.setUint32(0, w); dv.setUint32(4, h); ihdr.set([1, 3, 0, 0, 0], 8);
  const plte = new Uint8Array([0x33, 0xff, 0x66, 0x03, 0x12, 0x08]);
  const rowBytes = Math.ceil(w / 8), raw = new Uint8Array((rowBytes + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (bits[Math.floor(y / S) * W + Math.floor(x / S)]) raw[y * (rowBytes + 1) + 1 + (x >> 3)] |= 0x80 >> (x & 7);
  const z = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
  const png = new Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("PLTE", plte), chunk("IDAT", z), chunk("IEND", new Uint8Array(0))], { type: "image/png" });
  const ms = performance.now() - t0;
  const bmp = await createImageBitmap(png);
  return { ms, bytes: png.size, w: bmp.width, h: bmp.height };
});
console.log(JSON.stringify(out));
await browser.close();
