import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const root = "artifacts/v12/saves/";
fs.mkdirSync(root, { recursive: true });
const b = await chromium.launch({ channel: "chrome", args: ["--enable-gpu"] });
try {
  const p = await b.newPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1.5,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(7000);
  const tap = async (q) => {
    await p.locator(q).tap();
    await p.waitForTimeout(130);
  };
  const state = () => p.evaluate(() => JSON.parse(localStorage.cosmic));
  const snap = async (name) => p.screenshot({ path: root + name + ".png" });
  await p.addInitScript(() => {
    if (!localStorage.cosmic) {
      localStorage.fleet = "3";
      localStorage.cosmic = JSON.stringify({
        cash: 5800,
        levels: [1, 2, 3],
        pilot: {
          visited: 63,
          claimed: 3,
          progress: [8, 1, 3, 0, 1, 0, 6, 0],
          tracked: 2,
          paint: 1,
          cockpit: 1,
          wings: 2,
          engine: 1,
        },
      });
    }
    const get = HTMLCanvasElement.prototype.getContext;
    window.renders = 0;
    HTMLCanvasElement.prototype.getContext = function (...params) {
      const ctx = get.apply(this, params);
      if (params[0] === "webgl2" && ctx && !ctx.counted) {
        ctx.counted = true;
        const clear = ctx.clear.bind(ctx);
        ctx.clear = (...args) => {
          if (!ctx.getParameter(ctx.FRAMEBUFFER_BINDING)) window.renders++;
          return clear(...args);
        };
      }
      return ctx;
    };
  });
  await p.goto(
    process.env.URL || fs.readFileSync("artifacts/url.txt", "utf8").trim(),
  );
  await p.waitForTimeout(1950);
  assert.equal(await p.locator("#shipName").innerText(), "Kuyruklu Yıldız");
  await tap("#logbook");
  await tap("#node5");
  await tap("#go");
  await p.waitForTimeout(1300);
  await p.keyboard.down("Space");
  await p.waitForTimeout(2700);
  await p.keyboard.up("Space");
  await tap("#mag");
  await p.waitForTimeout(1800);
  await snap("mined");
  await tap("#base");
  await tap("#boost");
  await p.locator("#sale").waitFor({ timeout: 26000 });
  await snap("haul");
  await tap("#sell");
  const s = await state();
  console.log("V8 migration", s.cash, s.levels, s.pilot);
  assert.ok(s.pilot.oreBank >= 5);
  assert.equal(s.pilot.claimed, 3);
  assert.deepEqual(s.levels, [1, 2, 3]);
  await p.reload();
  await p.waitForTimeout(1700);
  await tap("#logbook");
  await tap('[data-tab="3"]');
  await tap("[data-forge]");
  await snap("forge");
  await tap("#exitAtlas");
  await tap("#fleet");
  for (let i = 0; i < 5; i++) await tap("#next");
  await snap("echo");
  await tap("#confirm");
  const f = await state();
  assert.equal(f.cash, s.cash - 3200);
  assert.equal(f.pilot.forged, 0);
  assert.equal(f.pilot.oreBank, s.pilot.oreBank - 5);
  await p.reload();
  await p.waitForTimeout(1700);
  assert.equal(await p.locator("#shipName").innerText(), "Yankı");
  await tap("#fly");
  await tap("#pause");
  await p.locator("#fps").selectOption("30");
  await tap("#resume");
  await p.waitForTimeout(400);
  const hz = await p.evaluate(async () => {
    const start = performance.now();
    const a = window.renders;
    await new Promise((resolve) => setTimeout(resolve, 3000));
    return ((window.renders - a) * 1000) / (performance.now() - start);
  });
  console.log("30 cap", hz);
  assert.ok(hz > 25 && hz < 34);
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await b.close();
}
