import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const root = "artifacts/v14/" + (process.env.PASS || "lobby") + "/";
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
  p.on("pageerror", (e) => {
    console.log(e);
    errors.push(e.message);
  });
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text());
  });
  const tap = (id) => p.locator("#" + id).tap({ timeout: 3500 });
  const snap = async (name) => {
    await p.waitForTimeout(250);
    await p.screenshot({ path: root + name + ".png" });
  };
  await p.goto(process.env.URL || "http://localhost:4174/");
  await p.waitForSelector("#fly", { timeout: 4000 });
  await p.waitForTimeout(420);
  await snap("splash");
  await p.waitForTimeout(1160);
  await snap("home");
  await tap("fleet");
  await snap("falcon");
  await tap("next");
  await snap("ice");
  await tap("next");
  await snap("ray");
  await tap("confirm");
  await p.reload();
  await p.waitForTimeout(1700);
  assert.equal(await p.locator("#shipName").innerText(), "Gece Vatozu");
  await tap("routes");
  await snap("routes");
  await p.locator("#routeMenu form button").tap();
  await tap("fly");
  const checkClassic = async () => {
    await p.waitForFunction(
      () => document.querySelector("#region").textContent === "CLOUDFALL",
      null,
      { timeout: 4000 },
    );
    for (const id of [
      "boss",
      "round",
      "switchRoute",
      "primeRoute",
      "expedition",
    ])
      assert.equal(await p.locator("#" + id).isVisible(), false, id);
    assert.ok(await p.locator("#compass").isVisible());
  };
  await checkClassic();
  await snap("flight");
  await tap("fire");
  await tap("pause");
  await snap("paused");
  await tap("toHome");
  await p.waitForTimeout(1750);
  await p.setViewportSize({ width: 640, height: 320 });
  await snap("narrow");
  await tap("fleet");
  await snap("narrowFleet");
  await tap("prev");
  await tap("confirm");
  await tap("fly");
  await checkClassic();
  await snap("narrowFlight");
  console.log("fleet, routes, persist, Classic, pause, home, 640x320", errors);
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
