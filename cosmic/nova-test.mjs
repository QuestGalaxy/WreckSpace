import { chromium } from "playwright";
import { gameURL, evidence } from "./evidence.mjs";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome", args: ["--enable-gpu"] });
try {
  const p = await b.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 800, height: 450 },
    deviceScaleFactor: 1.5,
  });
  p.on("pageerror", console.error);
  await p.goto(gameURL());
  await p.waitForSelector("#region:not(:empty)");
  const dev = await p.context().newCDPSession(p);
  const rect = await p.locator("#fire").boundingBox();
  const fire = {
    x: rect.x + rect.width / 2,
    y: rect.y + rect.height / 2,
    id: 1,
  };
  await dev.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [fire],
  });
  let last = "",
    complete = false;
  for (let i = 0; i < 360; i++) {
    if (i % 42 === 11) {
      await dev.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await p.locator("#boost").tap();
      await dev.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [fire],
      });
    }
    await p.waitForTimeout(150);
    const text = await p.locator("#tip").innerText();
    if (text !== last) {
      console.log(i, text, await p.locator("#load").innerText());
      last = text;
      if (text.includes("NOVA")) {
        complete = true;
        await p.screenshot({ path: evidence + "nova.png" });
        break;
      }
    }
  }
  assert.ok(complete);
} finally {
  await b.close();
}
