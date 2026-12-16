import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome", args: ["--enable-gpu"] });
const p = await b.newPage({
  viewport: { width: 844, height: 390 },
  isMobile: true,
  hasTouch: true,
});
let errors = [];
p.on("pageerror", (e) => {
  console.log(e);
  errors.push(e.message);
});
const tap = (s) => p.locator(s).first().tap({ timeout: 4000 }),
  wait = (t) => p.waitForTimeout(t),
  snap = (n) => p.screenshot({ path: "artifacts/v14/leg" + n + ".png" });
try {
  await p.goto(process.env.URL || "http://localhost:4174/");
  await wait(1900);
  await tap("#story");
  await tap("#duration");
  await snap("menu");
  await tap("#begin");
  await wait(500);
  await tap("#skipScene");
  await wait(600);
  await p.keyboard.down("KeyD");
  await wait(440);
  await p.keyboard.up("KeyD");
  await wait(1900);
  await snap(0);
  await wait(3200);
  console.log("gate", await p.locator("#missionLabel").innerText());
  assert.match(await p.locator("#missionLabel").innerText(), /1\/18/);
  for (let i = 1; i <= 2; i++) {
    await p.evaluate((i) => {
      const o = JSON.parse(localStorage.cosmic);
      o.story.legs ??= Array(10).fill(0);
      o.story.steps[0] = o.story.legs[0] = i;
      localStorage.cosmic = JSON.stringify(o);
    }, i);
    await p.reload();
    await wait(1650);
    await tap("#story");
    await tap("#begin");
    await wait(700);
    if (i === 1) await p.keyboard.down("Space");
    await wait(2450);
    await snap(i);
    if (i === 1) {
      await p.keyboard.down("KeyD");
      await wait(500);
      await p.keyboard.up("KeyD");
    } else {
      await wait(1100);
      await tap("#mag");
    }
    await wait(1900);
    await p.keyboard.up("Space");
    const label = await p.locator("#missionLabel").innerText();
    console.log(label);
    assert.match(label, i === 1 ? /1\/16/ : /1\/15/);
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
