import { webkit } from "playwright";
import assert from "node:assert/strict";
import { gameURL, evidence } from "./evidence.mjs";
const b = await webkit.launch();
try {
  const p = await b.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 740, height: 360 },
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1",
  });
  await p.goto(gameURL());
  await p.waitForSelector("#region:not(:empty)");
  await p.touchscreen.tap(355, 180);
  await p.locator("#pause").tap();
  await p.locator("#install").tap({ timeout: 4000 });
  assert.match(await p.locator("#installHelp").innerText(), /Safari/);
  await p.screenshot({ path: evidence + "ios-help.png" });
  await p.addInitScript(() =>
    Object.defineProperty(navigator, "standalone", { value: true }),
  );
  await p.reload();
  await p.waitForSelector("#region:not(:empty)");
  assert.equal(await p.locator("#install").evaluate((x) => x.hidden), true);
  console.log(
    "WebKit simulated iPhone instructions and standalone detection passed",
  );
} finally {
  await b.close();
}
