import { chromium } from "playwright";
import { gameURL, evidence } from "./evidence.mjs";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-gpu"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 800, height: 450 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1.5,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(gameURL() + "honeycore.html");
  await p.waitForSelector("#mods", { timeout: 8000 });
  async function pick() {
    await p.locator("#mods").tap();
    const labels = await p.locator("#cards strong").allInnerTexts();
    console.log(labels);
    await p.locator("#cards button").first().tap();
    await p.waitForTimeout(160);
  }
  await pick();
  const session = await p.context().newCDPSession(p);
  const f = await p.locator("#fire").boundingBox();
  await p.evaluate(() => {
    window.gaps = [];
    let t;
    function run(now) {
      if (t) gaps.push(now - t);
      t = now;
      requestAnimationFrame(run);
    }
    requestAnimationFrame(run);
  });
  await session.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ id: 2, x: f.x + f.width / 2, y: f.y + f.height / 2 }],
  });
  await p.waitForTimeout(3200);
  await session.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  console.log(
    await p.evaluate(() => {
      let sorted = gaps.slice().sort((a, b) => a - b);
      return {
        frames: gaps.length,
        avgFPS: (1000 * gaps.length) / gaps.reduce((a, b) => a + b),
        p95: sorted[Math.floor(sorted.length * 0.95)],
        max: sorted.at(-1),
      };
    }),
  );
  let next = 0,
    end = Date.now() + 105000;
  while (!(await p.locator("#sale").isVisible())) {
    if (Date.now() > end) throw Error("route timeout");
    if (await p.locator("#mods").isVisible()) await pick();
    if (Date.now() > next) {
      await p.locator("#boost").tap();
      await p.locator("#mag").tap();
      next = Date.now() + 6250;
    }
    await p.waitForTimeout(260);
  }
  console.log(
    await p.locator("#summary").innerText(),
    await p.locator("#active svg").count(),
  );
  await p.locator("#sell").tap();
  await p.waitForTimeout(300);
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.cosmic).best), 0);
  console.log("PASS short route excludes record", errors);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
