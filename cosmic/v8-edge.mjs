import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const root = "artifacts/v12/edge/";
fs.mkdirSync(root, { recursive: true });
const b = await chromium.launch({ channel: "chrome", args: ["--enable-gpu"] });
try {
  const p = await b.newPage({
    viewport: { width: 667, height: 375 },
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(5500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const tap = async (selector) => {
    await p.locator(selector).tap();
    await p.waitForTimeout(160);
  };
  const state = () => p.evaluate(() => JSON.parse(localStorage.cosmic));
  const snap = (name) => p.screenshot({ path: root + name + ".png" });
  await p.goto(process.env.URL || "http://localhost:4174/");
  await p.waitForTimeout(1800);
  await tap("#fleet");
  for (let i = 0; i < 3; i++) await tap("#next");
  await tap("#paint");
  assert.ok(await p.locator("#confirm").isDisabled());
  await snap("locked");
  await tap("#workshop");
  await p.keyboard.press("Escape");
  await p.waitForTimeout(250);
  assert.ok(await p.locator("#workshop").isVisible());
  assert.ok(!(await p.locator("#atlas").isVisible()));
  await tap("#workshop");
  await tap('[data-tab="1"]');
  await tap('[data-track="1"]');
  await snap("track");
  assert.equal((await state()).pilot.tracked, 1);
  await tap("#go");
  await p.waitForTimeout(1400);
  assert.equal(await p.locator("#region").innerText(), "VEGA IX");
  assert.equal((await state()).pilot.paint, 0);
  assert.equal(await p.evaluate(() => localStorage.fleet), undefined);
  await tap("#mag");
  await p.waitForTimeout(350);
  await tap("#navMap");
  await tap('[data-tab="1"]');
  await tap('[data-claim="1"]');
  assert.equal((await state()).cash, 1880);
  await tap("#exitAtlas");
  await tap("#pause");
  await tap("#toHome");
  await p.waitForTimeout(1800);
  await tap("#fleet");
  await tap("#engine");
  await tap("#confirm");
  const a = await state();
  assert.equal(a.pilot.claimed, 2);
  assert.equal(a.cash, 1880);
  assert.equal(a.pilot.engine, 1);
  await tap("#routes");
  await snap("routes");
  await tap("#explore");
  await tap('[data-tab="1"]');
  assert.equal(await p.locator('[data-claim="1"]').count(), 0);
  await tap('[data-track="7"]');
  assert.equal(await p.locator("#node3").getAttribute("aria-pressed"), "true");
  await snap("port");
  assert.deepEqual(errors, []);
  console.log(
    "PASS locked preview, modal Escape, unsaved paint, pilot tracking and rescue, persistent claim, routes and scrolling",
  );
} finally {
  await b.close();
}
