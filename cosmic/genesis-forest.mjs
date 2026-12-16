import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const ios = !!process.env.IOS;
const b = ios
  ? await webkit.launch()
  : await chromium.launch({ channel: "chrome", args: ["--enable-gpu"] });
const dir =
  "artifacts/v85/" +
  (process.env.GENESIS_URL ? "prod-" : "") +
  (ios ? "webkit" : "chrome");
mkdirSync(dir, { recursive: true });
try {
  const p = await b.newPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(-450));
  });
  const snap = async (name) => {
    await p.screenshot({ path: dir + "/" + name + ".png" });
    console.log(name, await p.textContent("#goal"));
  };
  const tap = (id) => p.tap("[data-act=" + id + "]");
  const until = (id, word) =>
    p.waitForFunction(
      ([id, word]) => document.querySelector(id).textContent.includes(word),
      [id, word],
      { timeout: 48000 },
    );
  p.setDefaultTimeout(12000);
  await p.goto(
    process.env.GENESIS_URL || "http://127.0.0.1:5187/genesis.html?slot=12",
  );
  await p.tap("#play");
  await p.waitForTimeout(900);
  await snap("forest");
  await p.tap("#pause");
  await tap("photo");
  await snap("photo");
  await p.tap("#exitPhoto");
  await tap("back");
  await p.evaluate(() => {
    window.samples = [];
    let last;
    requestAnimationFrame(function next(t) {
      if (last) window.samples.push(t - last);
      last = t;
      requestAnimationFrame(next);
    });
  });
  await p.tap("#action");
  await p.waitForTimeout(780);
  await snap("break");
  await until("#goal", "recovered");
  await snap("loot");
  await p.tap("#pip");
  await tap("journal");
  for (const width of [667, 844, 1024, 1366]) {
    await p.setViewportSize({
      width,
      height: width === 667 ? 320 : width === 844 ? 390 : 768,
    });
    assert.ok(
      await p
        .locator("#panel")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
  }
  await p.setViewportSize({ width: 844, height: 390 });
  await snap("journal");
  await p.locator("summary").first().tap();
  await p.locator("[data-act^=model]").first().tap();
  await p.locator("#model").press("ArrowRight");
  await snap("specimen");
  await tap("journal");
  await p.locator("[data-act^=page]").first().tap();
  await p.waitForTimeout(5000);
  await snap("ascent");
  await until("#goal", "signal ·");
  await until("#info", "Scanning");
  await snap("survey");
  await p.waitForFunction(
    () =>
      !document.querySelector("#place").textContent.includes("FIELD SURVEY"),
    null,
    { timeout: 46000 },
  );
  await snap("discovery");
  await p.tap("#pip");
  await tap("journal");
  await until("#sheet", "1 of 100");
  console.log(
    "frames",
    await p.evaluate(() => {
      const a = samples.sort((a, b) => a - b);
      return [
        a.length,
        ...[0.5, 0.95, 0.99, 1].map((q) => a[Math.floor(q * (a.length - 1))]),
        a.filter((x) => x > 50).length,
      ];
    }),
  );
  await p.reload();
  await p.tap("#play");
  await p.tap("#pip");
  await tap("journal");
  await until("#sheet", "1 of 100");
  await snap("saved");
  await tap("pip");
  await tap("survey");
  await tap("zone2");
  await until("#goal", "bright core");
  await p.waitForTimeout(700);
  await snap("cave");
  await p.tap("#action");
  await until("#goal", "recovered");
  await snap("cave-loot");
  assert.deepEqual(errors, []);
  console.log("passed");
} catch (e) {
  console.log(e);
  process.exitCode = 1;
} finally {
  await b.close();
}
