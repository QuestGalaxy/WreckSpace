import { evidence, gameURL } from "./evidence.mjs";
import { webkit } from "playwright";

import assert from "node:assert/strict";
const browser = await webkit.launch();
try {
  const p = await browser.newPage({
    viewport: { width: 844, height: 390 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text());
  });
  console.log("Playwright WebKit", browser.version());
  await p.goto(gameURL());
  console.log(
    await p.evaluate(() => [
      navigator.userAgent,
      document.querySelector("canvas")?.width,
    ]),
    errors,
  );
  await p.waitForSelector("#region:not(:empty)", { timeout: 7000 });
  await p.touchscreen.tap(300, 120);
  await p.locator("#boost").tap();
  await p.waitForTimeout(2100);
  await p.screenshot({ path: evidence + "webkit.png" });
  console.log(await p.locator("#load").innerText());
  assert.notEqual(await p.locator("#load").innerText(), "0/80");
  await p.locator("#pause").tap();
  await p.waitForSelector("#resume");
  await p.locator("#resume").tap();
  await p.waitForTimeout(2200);
  console.log("WebKit smoke", await p.locator("#debug").textContent());
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
