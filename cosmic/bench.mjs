import { evidence, gameURL } from "./evidence.mjs";
import { chromium } from "playwright";
import fs from "node:fs";
fs.writeFileSync(evidence + "results.jsonl", "");
const browser = await chromium.launch({
  channel: "chrome",
  args: [
    "--enable-gpu",
    "--enable-precise-memory-info",
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
  ],
});
const p = await browser.newPage({
  viewport: { width: 844, height: 390 },
  deviceScaleFactor: 1.5,
  hasTouch: true,
});
p.on("pageerror", console.error);
p.on("console", (e) => {
  if (e.type() === "error") console.error(e.text());
});
await p.goto(gameURL());
await p.waitForSelector("#region:not(:empty)");
console.log(
  browser.version(),
  await p.evaluate(() => {
    const gl = document.querySelector("canvas").getContext("webgl2");
    window.samples = [];
    let prev = 0;
    function measure(now) {
      if (prev)
        samples.push([
          Math.round(now),
          Math.round((now - prev) * 10) / 10,
          document.getElementById("region").textContent,
          gl.canvas.width,
        ]);
      prev = now;
      requestAnimationFrame(measure);
    }
    requestAnimationFrame(measure);
    return gl.getParameter(
      gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL,
    );
  }),
);
const wait = (n) => p.waitForTimeout(n),
  key = (k) => p.keyboard.press(k);
const read = async (label) => {
  const m = await p.evaluate(() => ({
    frames: samples.splice(0),
    mem: performance.memory.usedJSHeapSize,
    info: document.querySelector("#debug").textContent,
    cash: document.querySelector("#cash").textContent,
    cargo: document.querySelector("#load").textContent,
  }));
  fs.appendFileSync(
    evidence + "results.jsonl",
    JSON.stringify({ label, ...m }) + "\n",
  );
  const v = m.frames.map((x) => x[1]).sort((a, b) => a - b);
  console.log(
    label,
    m.frames.at(-1),
    v.length,
    v[Math.floor(v.length * 0.95)],
    v.at(-1),
    m.mem,
    m.info,
    m.cash,
    m.cargo,
  );
};
await p.touchscreen.tap(400, 260);
const enter = async () => {
  for (let j = 0; j < 3; j++) {
    await key("Shift");
    await wait(6300);
  }
  await p.waitForFunction(
    () => document.getElementById("region").textContent === "HONEYCORE",
  );
  await p.locator("#pause").click();
  await p.locator("#rescue").click();
  await wait(3200);
};
await enter();
await p.mouse.move(410, 200);
await p.mouse.down();
await read("approach");
let start = Date.now();
while (Date.now() - start < 61000) {
  const dt = Date.now() - start;
  await p.mouse.move(
    410 + Math.round(191 * Math.sin(dt * 0.00076)),
    200 + Math.round(47 * Math.sin(dt * 0.0022)),
    { steps: 2 },
  );
  await wait(74);
}
await p.mouse.up();
await read("dense");
await p.locator("#pause").click();
await p.locator("#reset").click();
start = Date.now();
let lap = 0;
do {
  lap++;
  await enter();
  await p.mouse.move(400, 200);
  await p.mouse.down();
  await wait(2100);
  await p.mouse.up();
  await read("mine" + lap);
  let shift = 0,
    until = Date.now() + 139000;
  while (!(await p.locator("#sale").isVisible())) {
    if (Date.now() > until) {
      await p.screenshot({ path: evidence + "error.png" });
      throw Error("timeout");
    }
    if (Date.now() > shift) {
      await key("Shift");
      await key("e");
      shift = Date.now() + 6300;
    }
    await wait(360);
  }
  await p.locator("#sell").click();
  await wait(370);
  await read("sale" + lap);
} while (Date.now() - start < Number(process.env.LOOP_MS ?? 600000));
await p.reload();
await p.waitForTimeout(1000);
console.log("reload", await p.locator("#cash").innerText());
await browser.close();
