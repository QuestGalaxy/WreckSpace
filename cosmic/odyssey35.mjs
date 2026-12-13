import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const wk = process.env.WK,
  dir = "artifacts/v35/" + (process.env.PASS || "local") + (wk ? "-wk" : "");
fs.mkdirSync(dir, { recursive: true });
const b = wk
  ? await webkit.launch()
  : await chromium.launch({ channel: "chrome", args: ["--enable-gpu"] });
try {
  const p = await b.newPage({
    viewport: wk ? { width: 667, height: 320 } : { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e);
  });
  p.on("console", (m) => {
    if (/GL_INVALID|Shader Error|VALIDATE_STATUS/.test(m.text()))
      errors.push(m.text());
  });
  const wait = (ms) => p.waitForTimeout(ms),
    tap = (id) =>
      p
        .locator(id.startsWith("#") ? id : '[data-act="' + id + '"]')
        .first()
        .tap({ timeout: 5500 }),
    snap = async (n) => {
      await wait(220);
      await p.screenshot({ path: dir + "/" + n + ".png" });
    };
  const state = () => p.evaluate(() => JSON.parse(localStorage.cosmic).colony);
  await p.goto(process.env.URL || "http://localhost:4174/");
  await wait(1900);
  await tap("#fly");
  await wait(820);
  await tap("#pace");
  await wait(160);
  await tap("#pace");
  await wait(180);
  assert.match(await p.locator("#pace").innerText(), /Hold/);
  await p.keyboard.down("Space");
  await p.waitForFunction(
    () => JSON.parse(localStorage.cosmic).colony.legacy.sequence > 0,
    null,
    { timeout: 9000 },
  );
  await snap("fracture");
  await p.keyboard.up("Space");
  await wait(1800);
  await tap("#navMap");
  await tap("page-5");
  await snap("loot");
  assert.equal((await state()).legacy.loadout[0], 1);
  await tap("page-6");
  await snap("ark");
  await tap("page-3");
  await tap("profile");
  await tap("camera");
  await snap("ship");
  await tap("exit");
  await snap("cockpit");
  await tap("#navMap");
  await tap("page-3");
  await tap("camera");
  await tap("page-0");
  await tap("home");
  await tap("build-0");
  await snap("home");
  await tap("exit");
  await p.reload();
  await wait(1800);
  await tap("#fly");
  await wait(600);
  assert.equal((await state()).legacy.sequence, 1);
  assert.equal((await state()).level, 1);
  console.log("First ore, loadout, camera, pace, refinery and reload OK");
  if (process.env.DEEP) {
    await p.addInitScript(() => {
      const x = JSON.parse(localStorage.cosmic),
        c = x.colony,
        l = c.legacy;
      c.bank.fill(5000);
      c.level = 10;
      c.trophies = [0, 1, 2, 3];
      l.tech = Array.from({ length: 12 }, (_, i) => i);
      l.cores = 9;
      l.crew = 6;
      l.xp = 30000;
      l.shards = 48;
      localStorage.cosmic = JSON.stringify(x);
    });
    await p.reload();
    await wait(1800);
    await tap("#fly");
    await wait(540);
    await tap("#navMap");
    await tap("home");
    await tap("page-5");
    await tap("forge-1");
    await tap("page-7");
    for (let j = 0; j < 4; j++) await tap("district-" + j);
    await tap("page-6");
    for (let j = 0; j < 5; j++) await tap("assemble");
    assert.equal((await state()).legacy.ark, 5);
    await tap("page-0");
    await snap("city");
    await tap("page-8");
    await tap("aid-0");
    await snap("allies");
    await tap("page-1");
    await tap("gal-4");
    await snap("map");
    await tap("jump-36");
    await wait(700);
    await snap("titan");
    await wait(8700);
    await snap("event");
    assert.equal((await state()).visited.includes(36), true);
    console.log(
      "Late game",
      await p.locator("#reward35").textContent(),
      await p.locator("#debug").textContent(),
    );
  }
  assert.deepEqual(errors, []);
  console.log("OK");
} finally {
  await b.close();
}
