import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("artifacts/v65", { recursive: true });
const b = process.env.IOS
  ? await webkit.launch()
  : await chromium.launch({ channel: "chrome", args: ["--enable-gpu"] });
try {
  const p = await b.newPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 400));
  });
  p.setDefaultTimeout(8000);
  const wait = (ms) => p.waitForTimeout(ms);
  const snap = async (n) => {
    await wait(680);
    await p.screenshot({ path: "artifacts/v65/" + n + ".png" });
  };
  const tap = async (s) => {
    await p.tap(s.startsWith("#") ? s : "[data-act=" + s + "]");
    await wait(160);
  };
  await p.goto(
    process.env.GENESIS_URL || "http://127.0.0.1:5187/genesis.html?slot=7",
  );
  try {
    await tap("#play");
    await tap("#map");
    await snap("atlas");
    await tap("pick4");
    await tap("jump");
    await snap("prism");
    const rect = await p.locator("#fire").boundingBox();
    await p.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
    await p.mouse.down();
    await wait(3500);
    await p.mouse.up();
    await snap("harvest");
    await tap("#action");
    await snap("trade");
    await tap("sell");
    await tap("expand");
    await tap("back");
    await p.reload();
    await tap("#play");
    await tap("#action");
    assert.match(await p.innerText("#panel"), /Outpost 1\/3/);
    await tap("atlas");
    await tap("pick9");
    await tap("jump");
    await snap("honey");
    assert.match(await p.innerText("#action"), /Mine Honeycore/);
    await tap("#action");
    await wait(3100);
    await snap("honey2");
    await tap("#map");
    await tap("cruise");
    await snap("manual");
    assert.match(await p.innerText("#action"), /Stop cruise/);
    if (errors.length) throw Error(errors.join());
    console.log("passed");
  } catch (e) {
    console.log(errors);
    await snap("oops");
    throw e;
  }
} finally {
  await b.close();
}
