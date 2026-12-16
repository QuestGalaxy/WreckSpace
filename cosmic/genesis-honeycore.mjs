import { chromium, webkit } from "playwright";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const ios = !!process.env.IOS,
  b = ios
    ? await webkit.launch()
    : await chromium.launch({ channel: "chrome", args: ["--enable-gpu"] });
const dir =
  "artifacts/v79/" +
  (process.env.GENESIS_URL ? "prod-" : "") +
  (ios ? "webkit" : "chrome");
mkdirSync(dir, { recursive: true });
const p = await b.newPage({
  viewport: { width: 844, height: 390 },
  isMobile: true,
  hasTouch: true,
});
const errors = [];
p.on("pageerror", (e) => errors.push(String(e)));
p.on("console", (m) => {
  if (m.type() === "error") {
    errors.push(m.text().slice(0, 900));
    console.log(errors.at(-1));
  }
});
const wait = (n) => p.waitForTimeout(n);
const snap = async (n) => {
  await p.screenshot({ path: dir + "/" + n + ".png" });
  console.log(n, await p.textContent("#goal"));
};
const tap = async (id) => p.tap("[data-act=" + id + "]");
p.setDefaultTimeout(8000);
const until = (id, match) =>
  p.waitForFunction(
    ([id, m]) =>
      document.getElementById(id).innerText.toLowerCase().includes(m),
    [id, match],
    { timeout: 42000 },
  );
try {
  await p.goto(
    process.env.GENESIS_URL || "http://127.0.0.1:5187/genesis.html?slot=11",
  );
  await p.waitForSelector("#play:enabled");
  await wait(670);
  await snap("hangar");
  await p.tap("#play");
  await p.evaluate(() => {
    window.samples = [];
    let a = 0;
    requestAnimationFrame(function loop(t) {
      if (a) window.samples.push(t - a);
      a = t;
      requestAnimationFrame(loop);
    });
  });
  await wait(1470);
  await snap("launch");
  await p.tap("#action");
  await wait(2200);
  await snap("approach");
  await until("goal", "hold fire");
  await wait(600);
  await snap("crown");
  const r = await p.locator("#fire").boundingBox();
  await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
  await p.mouse.down();
  await wait(1750);
  await snap("burst");
  await p.mouse.up();
  await until("action", "surface routes");
  await wait(450);
  await snap("gold");
  console.log(
    "frames median p95 max",
    await p.evaluate(() => {
      const a = samples.sort((a, b) => a - b);
      return [
        a.length,
        a[Math.floor(a.length * 0.5)],
        a[Math.floor(a.length * 0.95)],
        a.at(-1),
      ];
    }),
  );
  await p.tap("#action");
  await snap("routes");
  await tap("trace");
  await until("goal", "excavate");
  await wait(650);
  await snap("vault");
  await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
  await p.mouse.down();
  await until("info", "Choose another".toLowerCase());
  await p.mouse.up();
  await snap("echo");
  await p.tap("#action");
  await tap("zone2");
  await until("action", "send pip");
  await wait(950);
  await snap("crystal");
  await p.tap("#action");
  await until("goal", "recovered");
  await snap("recovered");
  await p.tap("#pip");
  await snap("inventory");
  assert.match(await p.innerText("#sheet"), /Echoes 1\/10/i);
  await tap("upgradePip");
  assert.match(await p.innerText("#sheet"), /Level 2/i);
  await tap("park");
  await wait(300);
  await snap("park");
  await p.reload();
  await p.tap("#play");
  await p.tap("#pip");
  assert.match(await p.innerText("#sheet"), /Level 2/i);
  assert.match(await p.innerText("#sheet"), /Plasma crystal × 1/i);
  await tap("wild");
  await snap("signals");
  await tap("find0");
  await until("info", "crack the meteor");
  await wait(550);
  await snap("meteor");
  await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
  await p.mouse.down();
  await until("goal", "crater explored");
  await p.mouse.up();
  await snap("impact");
  await p.tap("#action");
  await p.waitForSelector("[data-act=find2]");
  await tap("survey");
  await tap("base");
  await tap("unit0");
  await tap("unit5");
  await snap("base");
  assert.match(await p.innerText("#sheet"), /Dry dock · 1/i);
  assert.deepEqual(errors, []);
  console.log("passed");
} catch (e) {
  console.log(errors);
  await snap("error");
  throw e;
} finally {
  await b.close();
}
