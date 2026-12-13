import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-gpu"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  });
  await p.addInitScript(() => (localStorage.fleet = "2"));
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(process.env.URL || "http://localhost:4174/");
  await p.waitForTimeout(1900);
  await p.tap("#fly");
  await p.waitForTimeout(900);
  for (const phase of ["cruise", "boost", "dash"]) {
    if (phase === "boost") await p.tap("#boost");
    await p.waitForTimeout(phase === "dash" ? 620 : 240);
    await p.screenshot({
      path: "artifacts/v35/" + (process.env.PASS || "before") + phase + ".png",
    });
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
