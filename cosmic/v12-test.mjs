import { chromium, webkit } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const root = "artifacts/v12/" + (process.env.PASS || "first") + "/";
fs.mkdirSync(root, { recursive: true });
const engine = process.env.WK ? webkit : chromium;
const b = await engine.launch(
  engine === chromium ? { channel: "chrome", args: ["--enable-gpu"] } : {},
);
try {
  const size = { width: +process.env.W || 844, height: +process.env.H || 390 };
  const p = await b.newPage({
    viewport: size,
    deviceScaleFactor: 1.5,
    isMobile: true,
    hasTouch: true,
    ...(process.env.RECORD ? { recordVideo: { dir: root, size } } : {}),
  });
  p.setDefaultTimeout(4400);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text());
  });
  const tap = async (id) => {
    await p.locator(id).tap();
    await p.waitForTimeout(140);
  };
  const snap = async (name) => {
    await p.waitForTimeout(240);
    console.log(
      name,
      await p.locator("#region").textContent(),
      await p.locator("#load").textContent(),
    );
    await p.screenshot({ path: root + name + ".png" });
  };
  const tab = (i) => tap('[data-tab="' + i + '"]');
  const state = () => p.evaluate(() => JSON.parse(localStorage.cosmic));
  await p.goto(process.env.URL || "http://localhost:4174/");
  await p.waitForTimeout(1800);
  await tap("#fleet");
  await tap("#prev");
  await snap("supernova");
  await tap("#trial");
  await p.waitForTimeout(1200);
  await snap("trial");
  assert.ok(await p.locator("#endTrial").isVisible());
  await tap("#endTrial");
  await p.waitForTimeout(1800);
  await tap("#back");
  await tap("#logbook");
  await tab(4);
  await tap('[data-daily="0"]');
  assert.equal((await state()).cash, 1430);
  await snap("calendar");
  await tab(0);
  await tap('[data-chart="6"]');
  await snap("outer");
  for (const i of [6, 7, 8, 9, 10, 11]) {
    await tap("#node" + i);
    await tap("#go");
    await p.waitForTimeout(1220);
    await snap("world" + i);
    if (i === 6) {
      await tap("#lock");
      await tap("#auto");
      await tap("#cruise");
      await tap("#cruise");
    }
    if (i === 10) {
      await tap("#cruise");
      await p.waitForTimeout(5550);
      await snap("race");
    }
    await tap("#navMap");
    await tab(0);
  }
  await tap('[data-chart="0"]');
  for (const i of [0, 1]) {
    await tap("#node" + i);
    await tap("#go");
    await p.waitForTimeout(1200);
    await tap("#navMap");
    await tab(0);
  }
  await tab(2);
  await snap("pilot");
  await tap('[data-chart="12"]');
  await tap("#go");
  await p.waitForTimeout(1600);
  await snap("secret");
  await tap("#base");
  await tap("#boost");
  await p.locator("#sale").waitFor({ timeout: 26000 });
  await snap("receipt");
  await tap("#sell");
  await tap("#pause");
  await snap("options");
  await tap("#lefty");
  await p.locator("#fps").selectOption("30");
  await tap("#resume");
  await snap("lefty");
  await tap("#pause");
  await tap("#toHome");
  await p.waitForTimeout(1800);
  await tap("#fleet");
  for (let j = 0; j < 4; j++) await tap("#next");
  await snap("kor");
  await tap("#confirm");
  assert.equal(await p.evaluate(() => localStorage.fleet), "4");
  await tap("#fly");
  await snap("classic");
  assert.equal(await p.locator("#region").innerText(), "CLOUDFALL");
  assert.deepEqual(errors, []);
  console.log("OK", await state());
  await p.close();
  if (p.video()) await p.video().saveAs(root + "play.webm");
} finally {
  await b.close();
}
