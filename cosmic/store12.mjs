import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const dir = "artifacts/v12/store/";
fs.mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ channel: "chrome", args: ["--enable-gpu"] });
try {
  const p = await b.newPage({
    viewport: { width: 960, height: 540 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  });
  p.setDefaultTimeout(6000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const tap = async (selector) => {
    await p.locator(selector).tap();
    await p.waitForTimeout(180);
  };
  const wait = (ms) => p.waitForTimeout(ms);
  const snap = async (name) => {
    await p.screenshot({ path: dir + name + ".png" });
    console.log(name, await p.locator("#region").textContent());
  };
  await p.goto(
    process.env.URL || fs.readFileSync("artifacts/url.txt", "utf8").trim(),
  );
  await wait(2000);
  await snap("home");
  await tap("#fleet");
  await tap("#prev");
  await snap("hangar");
  await tap("#back");
  await tap("#logbook");
  await snap("galaxy");
  const go = async (i) => {
    await tap('[data-tab="0"]');
    if (i === 6) await tap('[data-chart="6"]');
    await tap("#node" + i);
    await tap("#go");
    await wait(1430);
  };
  await go(1);
  const cdp = await p.context().newCDPSession(p),
    r = await p.locator("#fire").boundingBox();
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: r.x + r.width * 0.5, y: r.y + r.height * 0.5, id: 1 }],
  });
  await wait(1860);
  await snap("honey");
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  for (const [i, name] of [
    [2, "reef"],
    [6, "magma"],
    [7, "ice"],
    [8, "eden"],
    [10, "neon"],
    [11, "storm"],
  ]) {
    await tap("#navMap");
    await go(i);
    await snap(name);
  }
  await tap("#base");
  await wait(1950);
  await snap("sunset");
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
