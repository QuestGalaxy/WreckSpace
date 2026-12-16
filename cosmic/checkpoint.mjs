import { webkit } from "playwright";
import assert from "node:assert/strict";
const b = await webkit.launch(),
  p = await b.newPage({
    viewport: { width: 667, height: 375 },
    isMobile: true,
    hasTouch: true,
  });
const errors = [];
p.on("pageerror", (e) => {
  errors.push(e.message);
  console.log(e);
});
const tap = (s) => p.locator(s).first().tap({ timeout: 6000 });
const shot = (n) =>
  p.screenshot({ path: "artifacts/v14/webkit-" + n + ".png" });
try {
  await p.goto(process.env.URL || "http://localhost:4174/");
  await p.waitForSelector("#fly");
  await p.evaluate(
    () =>
      (localStorage.cosmic = JSON.stringify({
        reduce: true,
        story: {
          cleared: 9,
          selected: 9,
          steps: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3],
          allies: 0,
          perks: Array(10).fill(4),
          pair: [0, 5],
        },
      })),
  );
  await p.reload();
  await p.waitForTimeout(2000);
  await tap("#story");
  await shot("book");
  assert.equal(
    await p
      .locator("#begin")
      .innerText()
      .then((t) => t.includes("Savaşa dön")),
    true,
  );
  await tap("#begin");
  await p.waitForSelector("#fiction[data-mode=fight]", { state: "attached" });
  await tap("#swap");
  await shot("fight");
  await p.locator("#advance").waitFor({ timeout: 65000 });
  await shot("lost");
  await tap("#advance");
  await p.waitForSelector("#fiction[data-mode=fight]", { state: "attached" });
  await p.waitForTimeout(900);
  await shot("retry");
  assert.equal(
    await p.evaluate(() => JSON.parse(localStorage.cosmic).story.cleared),
    9,
  );
  assert.deepEqual(errors, []);
  console.log("WebKit 667x375 checkpoint, loss, retry passed");
} finally {
  await b.close();
}
