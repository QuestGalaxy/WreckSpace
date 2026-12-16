import { evidence, gameURL } from "./evidence.mjs";
import { chromium } from "playwright";

import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: [
    "--enable-gpu",
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
  ],
});
const width = Number(process.argv[2] || 844),
  height = width === 844 ? 390 : 450;
const name = width === 844 ? "" : "narrow-";
const dir = evidence;
const p = await browser.newPage({
  viewport: { width, height },
  deviceScaleFactor: 1.5,
  isMobile: true,
  hasTouch: true,
  ...(name
    ? {}
    : {
        recordVideo: { dir: dir + "raw", size: { width: 844, height: 390 } },
      }),
});
const client = await p.context().newCDPSession(p);
p.on("pageerror", console.error);
p.on("console", (e) => {
  if (e.type() === "error") console.error(e.text());
});
const wait = (n) => p.waitForTimeout(n);
const clock = Date.now();
const log = async (tag) =>
  console.log(
    tag,
    ((Date.now() - clock) / 1000).toFixed(2),
    await p.locator("#load").textContent(),
    await p.locator("#hp").textContent(),
    await p.locator("#debug").textContent(),
  );
const snap = async (tag) => {
  await log(tag);
  await p.screenshot({ path: dir + name + tag + ".png" });
};
const zone = async (name) => {
  await p.waitForFunction(
    (s) => document.getElementById("region").textContent === s,
    name,
    { timeout: 90000 },
  );
  await log(name);
};
try {
  await p.goto(gameURL());
  await zone("CLOUDFALL");
  await p.touchscreen.tap(width * 0.5, height * 0.8);
  await wait(350);
  await snap("cloudfall");
  await zone("HONEYCORE");
  await wait(19400);
  const box = await p.locator("#fire").boundingBox();
  const touch = (type, points) =>
    client.send("Input.dispatchTouchEvent", { type, touchPoints: points });
  await touch("touchStart", [
    { id: 1, x: box.x + box.width / 2, y: box.y + box.height / 2 },
  ]);
  await wait(400);
  await snap("cubes");
  await wait(760);
  await snap("honeycore");
  await wait(1100);
  await touch("touchEnd", []);
  await zone("PRISM REEF");
  await wait(21700);
  await p.locator("#mag").tap();
  await wait(795);
  await snap("prism-reef");
  await zone("SUNSET PORT");
  await wait(21950);
  await snap("sunset-port");
  await p.locator("#sale").waitFor({ timeout: 45000 });
  await snap("sale");
  const receipt = await p.locator("#summary").innerText();
  console.log(receipt);
  let expected = 1280 + Number(receipt.split("+")[1].split(" ")[0]);
  assert.ok(expected > 1280);
  if (process.env.SHOP) {
    await p.locator("#hangar").tap();
    await snap("shop");
    await p.locator("#parts button").first().tap();
    await p.locator("#launch").tap();
    expected -= 400;
  } else await p.locator("#sell").tap();
  await zone("CLOUDFALL");
  await wait(200);
  assert.equal(await p.locator("#load").innerText(), "0/80");
  await p.reload();
  await zone("CLOUDFALL");
  assert.equal(
    await p.locator("#cash").innerText(),
    expected.toLocaleString("en-US"),
  );
  if (process.env.SHOP)
    assert.equal(
      await p.evaluate(
        () => JSON.parse(localStorage.getItem("cosmic")).levels[0],
      ),
      1,
    );
  console.log("Verified credit after reload", expected);
} finally {
  const video = p.video();
  await p.context().close();
  if (video) await video.saveAs(dir + "raw/tour.webm");
  await browser.close();
}
