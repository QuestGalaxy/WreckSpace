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
  const go = async (i) => {
    await tab(0);
    await tap("#node" + i);
    await tap("#go");
    await p.waitForTimeout(910);
  };
  await p.addInitScript(() => {
    window.framesV8 = [];
    let prev;
    function sample(now) {
      const flying =
        document.getElementById("home")?.hidden &&
        !document.querySelector("dialog[open]");
      if (flying && prev) window.framesV8.push(now - prev);
      prev = flying ? now : 0;
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  });
  await p.goto(process.env.URL || "http://localhost:4174/");
  await p.waitForTimeout(1800);
  await snap("home");
  await tap("#fleet");
  await tap("#paint");
  await tap("#wings");
  await tap("#engine");
  await tap("#cockpit");
  await snap("hangar");
  await tap("#confirm");
  await tap("#logbook");
  await snap("map");
  await tab(1);
  await snap("jobs");
  await tab(2);
  await snap("pilot");
  await tab(3);
  await tap('[data-buy="0"]');
  await snap("upgrades");
  await go(4);
  await snap("vega");
  await tap("#mag");
  await p.waitForTimeout(500);
  await tap("#navMap");
  await tab(1);
  await snap("ready");
  await tap('[data-claim="1"]');
  await go(5);
  await snap("umbra");
  await tap("#cruise");
  await tap("#cruise");
  await tap("#navMap");
  await go(0);
  await snap("cloud");
  await tap("#mag");
  await p.waitForTimeout(2800);
  await tap("#navMap");
  await tab(1);
  await snap("second");
  await tap('[data-claim="0"]');
  await go(1);
  await snap("honey");
  const fire = await p.locator("#fire").boundingBox();
  if (engine === chromium) {
    const d = await p.context().newCDPSession(p);
    await d.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [
        { x: fire.x + fire.width * 0.5, y: fire.y + fire.height * 0.5, id: 1 },
      ],
    });
    await p.waitForTimeout(2250);
    await snap("cut");
    await d.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  }
  await tap("#navMap");
  await go(2);
  await tap("#mag");
  await snap("reef");
  await tap("#navMap");
  await go(3);
  await snap("port");
  await tap("#boost");
  await p.locator("#sale").waitFor({ timeout: 35000 });
  await snap("sale");
  await tap("#hangar");
  await snap("saleShop");
  const balance = await p.locator("#funds").textContent();
  const flight = await p.evaluate(() => {
    const a = window.framesV8.sort((a, b) => a - b);
    return {
      samples: a.length,
      median: a[Math.floor(a.length * 0.5)],
      p95: a[Math.floor(a.length * 0.95)],
      over50: a.filter((n) => n > 50).length,
    };
  });
  console.log("RAF ms", JSON.stringify(flight));
  const saved = await p.evaluate(() => JSON.parse(localStorage.cosmic));
  assert.equal(saved.pilot.visited, 63);
  assert.equal(saved.pilot.claimed, 3);
  assert.equal(saved.levels[0], 1);
  for (const k of ["paint", "wings", "engine", "cockpit"])
    assert.equal(saved.pilot[k], 1);
  await p.reload();
  await p.waitForTimeout(1800);
  assert.ok(balance.includes(await p.locator("#homeCash").innerText()));
  await tap("#fleet");
  for (let i = 0; i < 3; i++) await tap("#next");
  await snap("unlocked");
  await tap("#confirm");
  await tap("#fly");
  await snap("classic");
  assert.equal(await p.evaluate(() => localStorage.fleet), "3");
  assert.equal(await p.locator("#region").innerText(), "CLOUDFALL");
  assert.deepEqual(errors, []);
  console.log("OK", balance);
  await p.close();
  if (p.video()) await p.video().saveAs(root + "play.webm");
} finally {
  await b.close();
}
