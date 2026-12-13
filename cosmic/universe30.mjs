import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const dir =
  "artifacts/v30/" +
  (process.env.PASS || "first") +
  (process.env.WK ? "-wk" : "");
fs.mkdirSync(dir, { recursive: true });
const browser = process.env.WK
  ? await webkit.launch()
  : await chromium.launch({ channel: "chrome", args: ["--enable-gpu"] });
try {
  const p = await browser.newPage({
    viewport: process.env.WK
      ? { width: 667, height: 320 }
      : { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e);
  });
  const tap = (s) =>
      p
        .locator(s.includes("#") ? s : '[data-act="' + s + '"]')
        .first()
        .tap({ timeout: 5000 }),
    wait = (t) => p.waitForTimeout(t),
    snap = async (n) => {
      await wait(250);
      await p.screenshot({ path: dir + "/" + n + ".png" });
    };
  const state = () => p.evaluate(() => JSON.parse(localStorage.cosmic).colony);
  await p.goto(process.env.URL || "http://localhost:4174/");
  await wait(1800);
  await tap("#fly");
  await wait(750);
  await snap("start");
  await p.evaluate(() => {
    window.samples = [];
    let last = performance.now();
    function sample(now) {
      window.samples.push(now - last);
      last = now;
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  });
  const fire = await p.locator("#fire").boundingBox();
  await p.mouse.move(fire.x + fire.width / 2, fire.y + fire.height / 2);
  await p.mouse.down();
  await wait(1150);
  await snap("burst");
  await wait(3200);
  await p.mouse.up();
  await snap("cargo");
  console.log(
    await p.locator("#load").innerText(),
    await p.locator("#journey").innerText(),
    await p.evaluate(() => {
      let a = samples.slice(1).sort((x, y) => x - y);
      return [
        a.length,
        a[a.length >> 1],
        a[Math.floor(0.95 * a.length)],
        a.at(-1),
      ];
    }),
  );
  await tap("#navMap");
  await snap("base");
  await tap("home");
  await snap("home");
  console.log(await state());
  await tap("build-0");
  assert.equal((await state()).level, 1);
  await snap("built");
  console.log(
    "Backdrop",
    await p
      .locator("#bridge")
      .evaluate((x) => getComputedStyle(x, "::backdrop").backdropFilter),
  );
  await tap("page-1");
  await snap("map");
  await tap("jump-2");
  await wait(640);
  await snap("reef");
  await tap("#navMap");
  await tap("page-2");
  await snap("fleet");
  await tap("page-3");
  await snap("ship");
  await tap("page-4");
  await snap("journal");
  await tap("exit");
  await p.reload();
  await wait(1750);
  await tap("#fly");
  await wait(420);
  assert.equal((await state()).level, 1);
  if (process.env.DEEP) {
    await p.addInitScript(() => {
      const data = JSON.parse(localStorage.cosmic);
      data.colony.bank.fill(3000);
      data.colony.surveyed = [0, 1, 2, 3, 4];
      localStorage.cosmic = JSON.stringify(data);
    });
    await p.reload();
    await wait(1800);
    await tap("#fly");
    await wait(500);
    await tap("#navMap");
    await tap("home");
    for (let i = 1; i < 10; i++) await tap("build-" + i);
    await snap("city");
    assert.deepEqual((await state()).active, [0]);
    await tap("page-2");
    await tap("drone-1");
    await tap("send-0");
    await snap("dispatch");
    await tap("page-3");
    await tap("tile-5");
    await tap("tile-4");
    await tap("gear-7");
    await snap("builder");
    await tap("page-2");
    await tap("equip-1");
    assert.deepEqual((await state()).active, [0, 1]);
    await tap("page-1");
    await tap("jump-8");
    await wait(640);
    await snap("guardian");
    await p.keyboard.down("Space");
    await wait(2500);
    await snap("battle");
    await wait(8500);
    await p.keyboard.up("Space");
    console.log(
      "guardian",
      await p.locator("#journey").innerText(),
      (await state()).trophies,
    );
    assert.deepEqual((await state()).trophies, [0]);
    await snap("victory");
    await tap("#navMap");
    await tap("page-1");
    await tap("gal-1");
    await tap("jump-12");
    await wait(17000);
    await snap("signal");
    assert.equal((await state()).lost.length, 0);
    assert.ok((await state()).events > 0);
    console.log(
      "signal",
      await p.locator("#tip").innerText(),
      await p.locator("#debug").textContent(),
    );
  }
  assert.deepEqual(errors, []);
  console.log("OK");
} finally {
  await browser.close();
}
