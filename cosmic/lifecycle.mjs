import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const context = await chromium.launchPersistentContext("", {
  viewport: { width: 844, height: 390 },
  hasTouch: true,
  channel: "chrome",
  headless: process.argv[2] !== "window",
  args: ["--enable-gpu"],
});
try {
  const p = await context.newPage();
  const cdp = await context.newCDPSession(p);
  await cdp.send("Emulation.setFocusEmulationEnabled", { enabled: false });
  await p.addInitScript(() => {
    window.observed = [];
    document.addEventListener("visibilitychange", () =>
      observed.push(document.visibilityState),
    );
    window.addEventListener("blur", () => observed.push("blur"));
  });
  await p.goto(process.env.URL || fs.readFileSync("artifacts/url.txt", "utf8"));
  await p.waitForSelector("#region:not(:empty)");
  await cdp.send("Emulation.setFocusEmulationEnabled", { enabled: false });
  await p.touchscreen.tap(300, 190);
  await p.waitForTimeout(200);
  await p.mouse.move(400, 200);
  await p.mouse.down();
  await p.waitForTimeout(200);
  const other = context.pages()[0];
  await other.bringToFront();
  await other.waitForTimeout(450);
  await p.bringToFront();
  await p.waitForTimeout(100);
  await p.mouse.up();
  console.log(
    await p.evaluate(() => ({
      events: observed,
      paused: document.querySelector("#menu").open,
    })),
  );
  assert.ok(
    await p.evaluate(
      () =>
        observed.includes("blur") ||
        (observed.includes("hidden") && observed.includes("visible")),
    ),
  );
  assert.ok(await p.locator("#menu").isVisible());
  await p.locator("#resume").tap();
  await p.waitForTimeout(150);
  assert.equal(await p.locator("#fire.active").count(), 0);
  console.log("PASS switch tab while firing");
} finally {
  await context.close();
}
