import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const ios = !!process.env.IOS;
const b = ios
  ? await webkit.launch()
  : await chromium.launch({ channel: "chrome", args: ["--enable-gpu"] });
const p = await b.newPage({
  viewport: ios ? { width: 844, height: 390 } : { width: 1280, height: 670 },
  isMobile: ios,
  hasTouch: ios,
});
const errors = [];
p.on("pageerror", (e) => errors.push(String(e)));
p.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
p.setDefaultTimeout(12000);
const dir = "artifacts/v51/" + (ios ? "webkit" : "chrome") + "/";
fs.mkdirSync(dir, { recursive: true });
const snap = async (id) => {
  await p.waitForTimeout(260);
  await p.screenshot({ path: dir + id + ".png" });
};
const click = async (id) => (ios ? p.tap(id) : p.click(id));
const act = (id) => click("[data-act=" + id + "]");
const wait = (ms) => p.waitForTimeout(ms);
const advance = async (seconds = 400) =>
  p.evaluate((t) => {
    for (let j = 0; j < t * 60 && !flight.arrived && !flight.blocked; j++)
      flight.step(1 / 60, { fire: false, x: 0, y: 0 });
    return [
      flight.s.target,
      flight.s.clock,
      flight.p.toArray(),
      flight.blocked,
      flight.s.done,
    ];
  }, seconds);
const firing = async (yes) => {
  if (!ios) return yes ? p.keyboard.down("Space") : p.keyboard.up("Space");
  const rect = await p.locator("#fire").boundingBox();
  if (yes) {
    await p.mouse.move(rect.x + 20, rect.y + 20);
    await p.mouse.down();
  } else await p.mouse.up();
};
const time = () =>
  p.evaluate(() => {
    let a = window.samples.slice(2).sort((a, b) => a - b);
    window.samples = [];
    return [
      a.length,
      a[Math.floor(a.length * 0.5)],
      a[Math.floor(a.length * 0.95)],
      a.at(-1),
    ];
  });
try {
  await p.goto("http://127.0.0.1:5187/genesis.html");
  await p.waitForSelector("#play:enabled");
  await snap("title");
  await click("#play");
  const sample = () =>
    p.evaluate(() => {
      let prev = performance.now();
      window.samples = [];
      function frame(t) {
        window.samples.push(t - prev);
        prev = t;
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  await sample();
  await snap("launch");
  for (const i of [0, 1, 2, 3, 4]) {
    if (i === 2) {
      await advance(40);
      await snap("route");
      await firing(true);
      await wait(1200);
      await firing(false);
      const flyTo = async (z) =>
        p.evaluate((destination) => {
          for (
            let tick = 0;
            tick < 18000 && flight.p.z > destination && !flight.blocked;
            tick++
          )
            flight.step(1 / 60, { fire: false, x: 0, y: 0 });
          return flight.p.z;
        }, z);
      assert.ok((await flyTo(-965)) <= -965);
      await snap("storm");
      assert.ok((await flyTo(-1305)) <= -1305);
      await snap("reef");
      await wait(1600);
      await snap("bridge");
      assert.ok((await flyTo(-2690)) <= -2690);
      await snap("planet");
      assert.ok((await flyTo(-2790)) <= -2790);
      await snap("valley");
      await wait(1450);
      await snap("arch");
    }
    console.log("arrive", await advance());
    await wait(i === 0 ? 600 : 1250);
    await snap("site" + i);
    await time();
    await firing(true);
    await wait(i > 1 ? 1000 : 710);
    await snap("fire" + i);
    await p.waitForFunction((n) => flight.s.target !== n, i);
    await firing(false);
    await snap("done" + i);
    if (i === 4) {
      await wait(1060);
      await snap("rift");
    }
    console.log(i, "timings", await time());
    if (i === 1 || i === 4) {
      await wait(170);
      console.log("home", await advance());
      await wait(1300);
      await snap("home" + i);
      await click("#action");
      await snap("dock" + i);
      await act("unload");
      for (let j = 0; j < (i === 1 ? 3 : 2); j++) {
        await act("build");
        await wait(90);
      }
      await snap("built" + i);
      const state = await p.evaluate(() => ({
        bank: flight.s.bank,
        level: flight.s.level,
        parts: flight.s.parts,
        changes: flight.changes.size,
      }));
      console.log(state);
      assert.deepEqual(state.bank, i === 1 ? [4, 1, 0, 0] : [16, 8, 5, 3]);
      await p.reload();
      await sample();
      await p.waitForSelector("#play:enabled");
      await click("#play");
      assert.deepEqual(await p.evaluate(() => flight.s.bank), state.bank);
      if (i === 1) {
        await click("#action");
        await act("leave");
      }
    }
  }
  await click("#map");
  await snap("chart");
  assert.deepEqual(errors, []);
} finally {
  console.log(errors);
  await b.close();
}
