import fs from "node:fs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { gameURL, evidence } from "./evidence.mjs";
fs.mkdirSync("artifacts/v22/", {recursive: true});
const b = await chromium.launchPersistentContext("", {
  isMobile: true,
  hasTouch: true,
  viewport: { width: 844, height: 390 },
  channel: "chrome",
  args: ["--enable-gpu"],
});
try {
  const c = b;
  const p = await c.newPage(),
    d = await c.newCDPSession(p);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await d.send("Page.enable");
  await p.goto(gameURL());
  await p.waitForSelector("#fly");
  await p.waitForFunction(() => !!navigator.serviceWorker.controller, null, {
    timeout: 12000,
  });
  const manifest = await d.send("Page.getAppManifest");
  console.log(manifest.url, manifest.errors);
  assert.equal(JSON.parse(manifest.data).display, "fullscreen");
  const { installabilityErrors } = await d.send("Page.getInstallabilityErrors");
  console.log("Installability", installabilityErrors);
  assert.deepEqual(installabilityErrors, []);
  await p.locator("#fly").tap();
  await p.waitForTimeout(800);
  console.log(
    "fullscreen",
    await p.evaluate(() => [
      !!document.fullscreenElement,
      document.fullscreenEnabled,
      innerWidth,
      innerHeight,
    ]),
  );
  await p.locator("#pause").tap();
  await p.waitForSelector("#menu");
  await p.screenshot({ path: "artifacts/v22/pause.png" });
  if (await p.evaluate(() => !!document.fullscreenElement))
    await p.locator("#full").tap();
  await p.waitForTimeout(450);
  await p.locator("#install").waitFor({ timeout: 3500 });
  await c.setOffline(true);
  await p.reload();
  await p.locator("#fly").tap();
  await p.waitForFunction(
    () => document.querySelector("#region").textContent === "CLOUDFALL",
    null,
    { timeout: 6500 },
  );
  const fire = await p.locator("#fire").boundingBox();
  await d.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [
      { x: fire.x + fire.width / 2, y: fire.y + fire.height / 2, id: 1 },
    ],
  });
  await p.waitForTimeout(3700);
  await d.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  const load = await p.locator("#load").textContent();
  console.log("Offline", load, errors);
  assert.notEqual(load, "0/80");
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
