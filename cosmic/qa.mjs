import { evidence, gameURL } from "./evidence.mjs";
import { chromium } from "playwright";

import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-gpu"],
});
const p = await browser.newPage({
  viewport: { width: 844, height: 390 },
  deviceScaleFactor: 1.5,
  hasTouch: true,
  isMobile: true,
});
const cdp = await p.context().newCDPSession(p);
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (e) => {
  if (e.type() === "error") errors.push(e.text());
});
const hold = (ms) => p.waitForTimeout(ms),
  tap = (id) => p.locator("#" + id).tap();
async function center(id, n) {
  const rect = await p.locator("#" + id).boundingBox();
  return { id: n, x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
}
const touch = (type, touchPoints = []) =>
  cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
const audio = () => p.evaluate(() => window.audio?.state);
await p.addInitScript(() => {
  const Context = window.AudioContext;
  window.AudioContext = class extends Context {
    constructor(...a) {
      super(...a);
      window.audio = this;
    }
  };
});
try {
  await p.goto(gameURL());
  await p.waitForSelector("#region:not(:empty)");
  for (const [width, height] of [
    [844, 390],
    [800, 450],
    [640, 320],
    [740, 360],
    [915, 412],
  ]) {
    await p.setViewportSize({ width, height });
    await hold(110);
    const rects = await p.evaluate(() =>
      Array.from(document.querySelectorAll(".pad")).map((e) =>
        e.getBoundingClientRect().toJSON(),
      ),
    );
    for (const r of rects) {
      assert.ok(
        r.width >= 48 &&
          r.height >= 48 &&
          r.x >= 0 &&
          r.y >= 0 &&
          r.right <= width + 0.1 &&
          r.bottom <= height + 0.1,
        JSON.stringify(r),
      );
      for (const b of rects)
        if (b !== r)
          assert.ok(
            Math.hypot(
              b.x + b.width / 2 - r.x - r.width / 2,
              b.y + b.height / 2 - r.y - r.height / 2,
            ) >=
              (b.width + r.width) / 2 - 0.5,
          );
    }
    console.log(
      width,
      height,
      "pad sizes",
      rects.map((q) => q.width),
    );
  }
  await p.setViewportSize({ width: 844, height: 390 });
  await hold(180);
  const a = await center("stick", 1),
    b = await center("fire", 2),
    d = await center("mag", 3);
  await touch("touchStart", [a, b, d]);
  await hold(110);
  a.x += 34;
  b.x -= 114;
  await touch("touchMove", [a, b, d]);
  await hold(280);
  assert.ok(await p.locator("#fire.active").count());
  assert.ok(await p.locator("#mag.active").count());
  assert.equal(await audio(), "running");
  assert.notEqual(
    await p.locator("#knob").evaluate((e) => e.style.transform),
    "",
  );
  await p.screenshot({ path: evidence + "multitouch.png" });
  await touch("touchCancel");
  await hold(200);
  assert.equal(await p.locator("#fire.active").count(), 0);
  assert.equal(await p.locator("#knob").evaluate((e) => e.style.transform), "");
  console.log("PASS 3 fingers, drag past control, cancel, audio");
  await p.setViewportSize({ width: 390, height: 844 });
  await hold(220);
  assert.ok(await p.locator("aside").isVisible());
  assert.equal(await audio(), "suspended");
  await p.setViewportSize({ width: 844, height: 390 });
  await hold(200);
  await p.screenshot({ path: evidence + "pause.png" });
  await tap("resume");
  await hold(150);
  assert.equal(await audio(), "running");
  console.log("PASS portrait, pause, resume");
  await touch("touchStart", [await center("fire", 7)]);
  await hold(120);
  await cdp.send("Page.setWebLifecycleState", { state: "frozen" });
  await hold(350);
  await cdp.send("Page.setWebLifecycleState", { state: "active" });
  await hold(250);
  await touch("touchCancel");
  if (!(await p.locator("#menu").isVisible())) {
    console.log(
      "frozen page did not dispatch visibilitychange, testing window blur",
    );
    await p.evaluate(() => window.dispatchEvent(new Event("blur")));
  }
  assert.ok(await p.locator("#menu").isVisible());
  await tap("reset");
  await hold(300);
  assert.equal(await audio(), "running");
  assert.equal(await p.locator("#fire.active").count(), 0);
  console.log("PASS lifecycle, restart, sound resumed");
  await tap("pause");
  await tap("reduce");
  await tap("sound");
  await tap("resume");
  await hold(250);
  assert.equal(await audio(), "suspended");
  await p.reload();
  await p.waitForSelector("#region:not(:empty)");
  assert.equal(await p.locator("#sound").isChecked(), false);
  console.log("PASS preferences persist");
  assert.deepEqual(errors, []);
  console.log("PASS no console errors");
} finally {
  console.log(errors);
  await browser.close();
}
