import fs from "node:fs";
fs.mkdirSync("artifacts/v40", { recursive: true });
import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome", args: ["--enable-gpu"] });
try {
  const ctx = await b.newContext({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  const p = await ctx.newPage(),
    err = [];
  p.on("pageerror", (e) => err.push(String(e)));
  p.on("console", (m) => {
    if (m.type() === "error") err.push(m.text());
  });
  const url = process.env.GENESIS_URL;
  assert.ok(url, "Set GENESIS_URL to the deployed Universe origin");
  const cdp = await ctx.newCDPSession(p);
  const wait = (ms) => p.waitForTimeout(ms);
  const snap = async (id) =>
    p.screenshot({ path: "artifacts/v40/live-" + id + ".png", scale: "css" });
  const tap = (id) => p.tap(id);
  const touch = async (down) => {
    const r = await p.locator("#fire").boundingBox();
    await cdp.send("Input.dispatchTouchEvent", {
      type: down ? "touchStart" : "touchEnd",
      touchPoints: down
        ? [{ x: r.x + r.width / 2, y: r.y + r.height / 2 }]
        : [],
    });
  };
  await p.goto(url);
  await p.waitForSelector("#play:enabled");
  await snap("title");
  await tap("#play");
  await wait(900);
  await snap("launch");
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  console.log(
    "service worker",
    await p.evaluate(() => navigator.serviceWorker.controller?.scriptURL),
  );
  await p.waitForFunction(
    () => document.querySelector("#goal").textContent.includes("Hold fire"),
    null,
    { timeout: 42000 },
  );
  await wait(420);
  console.log("arrived");
  await touch(true);
  await wait(740);
  await snap("fracture");
  await p.waitForFunction(
    () => document.querySelector("#hold").textContent === "28/80",
    null,
    { timeout: 20000 },
  );
  await touch(false);
  console.log("returning");
  await p.waitForFunction(
    () => document.querySelector("#action").textContent.includes("Dock"),
    null,
    { timeout: 37000 },
  );
  await tap("#action");
  await tap("[data-act=unload]");
  for (let i = 0; i < 3; i++) await tap("[data-act=build]");
  await snap("built");
  await ctx.setOffline(true);
  await p.reload({ waitUntil: "domcontentloaded" });
  await p.waitForSelector("#play:enabled");
  assert.equal(await p.textContent("#play"), "Continue");
  await tap("#play");
  await tap("#action");
  await snap("offline");
  console.log("offline", await p.textContent("#sheet"));
  assert.match(await p.textContent("#sheet"), /Launch.*Honeycore/);
  console.log("errors", err);
  assert.deepEqual(err, []);
} finally {
  await b.close();
}
