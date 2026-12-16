import { chromium } from "playwright";
import assert from "node:assert/strict";
const dir = "artifacts/v5/",
  base = process.env.URL || "http://localhost:5173/";
const b = await chromium.launch({ channel: "chrome", args: ["--enable-gpu"] });
try {
  const p = await b.newPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1.5,
    recordVideo: { dir: dir + "raw", size: { width: 844, height: 390 } },
  });
  const client = await p.context().newCDPSession(p),
    errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text().slice(0, 250));
  });
  const snap = async (n) => {
    await p.screenshot({ path: dir + n + ".png" });
    console.log(
      n,
      await p.locator("#tip").textContent(),
      await p.locator("#load").innerText(),
    );
  };
  await p.goto(base + "honeycore.html");
  await p.waitForSelector("#mods", { timeout: 5000 });
  await snap("ready");
  await p.locator("#mods").tap();
  await snap("draft");
  const options = await p
    .locator("#cards button")
    .evaluateAll((xs) => xs.map((x) => x.dataset.power));
  console.log(options);
  assert.equal(new Set(options).size, 3);
  await p.locator("#later").tap();
  await p.waitForTimeout(220);
  await p.locator("#mods").tap();
  await p
    .locator("#cards button")
    .nth(Math.max(0, options.indexOf("triple")))
    .tap();
  await p.waitForTimeout(280);
  const f = await p.locator("#fire").boundingBox();
  const start = Date.now();
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ id: 1, x: f.x + f.width * 0.5, y: f.y + f.height * 0.5 }],
  });
  for (const ms of [420, 670, 910, 1180, 1480, 1790, 2170, 2700]) {
    await p.waitForTimeout(Math.max(5, start + ms - Date.now()));
    await snap("hit" + ms);
  }
  await client.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await p.waitForTimeout(1650);
  await snap("after");
  await p.locator("#pause").tap();
  await p.locator("#reset").tap();
  await p.waitForSelector("#mods", { timeout: 2400 });
  assert.equal(await p.locator("#active svg").count(), 0);
  console.log(errors);
  assert.deepEqual(errors, []);
  await p.close();
  await p.video().saveAs(dir + "honey.webm");
} finally {
  await b.close();
}
