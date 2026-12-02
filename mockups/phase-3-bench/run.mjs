// Runs bench.html in the real Chrome (headless) and with 4x CPU throttling, and prints each renderer's costs.
import { chromium } from "@playwright/test";
import { pathToFileURL } from "node:url";
const url = pathToFileURL(new URL("./bench.html", import.meta.url).pathname).href;
const sizes = [[128, 96, 4], [160, 120, 3], [192, 144, 3]];
const kinds = ["dom", "svg", "img", "canvas"];
const pct = (a, p) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))];
const browser = await chromium.launch({ channel: "chrome" });
for (const throttle of [1, 4]) {
  console.log(`\n== CPU x${throttle} ==`);
  for (const [W, H, S] of sizes) {
    for (const kind of kinds) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle });
      await cdp.send("Performance.enable");
      await page.goto(url);
      const metric = async () => Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
      const mount = await page.evaluate(async ([k, W, H, S]) => { const t0 = performance.now(); window.b = makeBench(k, W, H, S); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); return { ms: performance.now() - t0, nodes: document.getElementsByTagName("*").length }; }, [kind, W, H, S]);
      const m0 = await metric();
      const st = await page.evaluate(async () => { const r = await stroke(window.b, 120); return r; });
      const m1 = await metric();
      const fl = await page.evaluate(async () => fill(window.b));
      const task = ((m1.TaskDuration - m0.TaskDuration) * 1000) / 120;
      const layout = ((m1.LayoutDuration - m0.LayoutDuration + m1.RecalcStyleDuration - m0.RecalcStyleDuration) * 1000) / 120;
      const dropped = st.gaps.filter((g) => g > 20).length;
      console.log(`${W}x${H}@${S} ${kind.padEnd(6)} mount ${mount.ms.toFixed(0).padStart(4)} ms (${mount.nodes} nodes) | stroke: script p95 ${pct(st.scripts, 0.95).toFixed(2)} ms, main thread ${task.toFixed(2)} ms/frame (style+layout ${layout.toFixed(2)}), gaps p95 ${pct(st.gaps, 0.95).toFixed(1)} ms, >20ms ${dropped}/120 | fill: script ${fl.script.toFixed(1)} ms, frame ${fl.frame.toFixed(1)} ms`);
      await page.close();
    }
  }
}
await browser.close();
