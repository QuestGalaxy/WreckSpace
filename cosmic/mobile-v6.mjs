import { chromium, webkit } from "playwright";
import { gameURL } from "./evidence.mjs";
import assert from "node:assert/strict";
for (const browser of [chromium, webkit]) {
  const b = await browser.launch(
    browser === chromium ? { channel: "chrome", args: ["--enable-gpu"] } : {},
  );
  try {
    const p = await b.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 640, height: 320 },
    });
    await p.goto(gameURL());
    await p.locator("#switchRoute").waitFor();
    if (browser === chromium) {
      await p.waitForFunction(() => !!navigator.serviceWorker.controller);
      await p.context().setOffline(true);
    }
    await p.locator("#expedition").tap();
    await p.waitForSelector("#mods", { timeout: 4800 });
    assert.equal(await p.locator("#region").innerText(), "AMBER CROWN");
    await p.locator("#mods").tap();
    const list = await p.locator("#cards button").allTextContents();
    for (const rect of await p
      .locator("#cards button,#later")
      .evaluateAll((xs) => xs.map((x) => x.getBoundingClientRect().toJSON())))
      assert.ok(rect.left >= 0 && rect.right <= 640 && rect.bottom <= 320);
    await p.locator("#later").tap();
    await p.waitForTimeout(220);
    await p.locator("#mods").tap();
    assert.deepEqual(await p.locator("#cards button").allTextContents(), list);
    await p.locator("#cards button").first().tap();
    await p.waitForTimeout(200);
    await p.locator("#switchRoute").tap();
    await p.waitForFunction(
      () => document.querySelector("#region").textContent === "CLOUDFALL",
    );
    console.log(
      browser.name(),
      "640x320, dialog fit, stable choices, both routes, offline",
      browser === chromium,
    );
  } finally {
    await b.close();
  }
}
