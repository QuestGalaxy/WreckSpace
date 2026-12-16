import { chromium, webkit } from "playwright";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const ios = !!process.env.IOS,
  b = ios
    ? await webkit.launch()
    : await chromium.launch({ channel: "chrome", args: ["--enable-gpu"] });
const dir =
  "artifacts/v65/" +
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
try {
  await p.goto(
    process.env.GENESIS_URL || "http://127.0.0.1:5187/genesis.html?slot=8",
  );
  await p.waitForSelector("#play:enabled");
  await wait(680);
  await snap("start");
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
  await wait(900);
  await snap("orbit");
  await wait(4900);
  await snap("air");
  await wait(5100);
  await snap("dive");
  await p.waitForFunction(
    () => document.querySelector("#goal").textContent.includes("Hold fire"),
    null,
    { timeout: 24000 },
  );
  await wait(650);
  await snap("valley");
  const rect = await p.locator("#fire").boundingBox();
  await p.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
  await p.mouse.down();
  await wait(1140);
  await snap("crack");
  await wait(550);
  await snap("split");
  await p.mouse.up();
  await p.waitForFunction(() =>
    document.querySelector("#action").textContent.includes("Return"),
  );
  await wait(1600);
  await snap("gold");
  console.log(
    "frames,median,p95,max",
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
  await snap("build");
  await tap("unit0");
  await tap("unit5");
  await snap("built");
  await tap("back");
  await wait(900);
  await snap("haven");
  await p.reload();
  await p.tap("#play");
  await p.tap("#action");
  await tap("works");
  assert.match(await p.innerText("#panel"), /Dry dock · 1/i);
  await tap("crown");
  await wait(700);
  await p.keyboard.down("ArrowRight");
  await wait(640);
  await p.keyboard.up("ArrowRight");
  await snap("manual");
  assert.match(await p.innerText("#goal"), /Free flight/i);
  assert.deepEqual(errors, []);
  console.log("passed");
} catch (e) {
  console.log(errors);
  await snap("error");
  throw e;
} finally {
  await b.close();
}
