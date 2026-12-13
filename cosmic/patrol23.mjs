import { webkit } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const folder = "artifacts/v23/";
fs.mkdirSync(folder, { recursive: true });
const b = await webkit.launch();
try {
  const p = await b.newPage({
    viewport: { width: 667, height: 300 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const tap = (s) => p.locator(s).first().tap({ timeout: 5000 });
  await p.goto(process.env.URL || "http://localhost:4174/");
  await p.evaluate(() => {
    const zero = () => Array(10).fill(0);
    localStorage.cosmic = JSON.stringify({
      cash: 500,
      story: {
        cleared: 1,
        selected: 1,
        steps: zero(),
        long: 2,
        perks: Array(10).fill(-1),
        allies: 0,
        pair: [0, 1],
        patrolCounts: [0, 1],
        patrolScores: [0, 25],
        streaks: [0, 1],
      },
    });
  });
  const launch = async () => {
    await p.reload();
    await p.waitForTimeout(1850);
    await tap("#story");
    await tap("#begin");
    await p.waitForSelector("#guide:visible");
  };
  await launch();
  await tap("#guide");
  await p.waitForFunction(
    () => JSON.parse(localStorage.cosmic).story.patrolCounts[1] === 2,
    null,
    { timeout: 15000 },
  );
  await launch();
  await p.waitForFunction(
    () => document.getElementById("load").textContent === "75 pts",
    null,
    { timeout: 4000 },
  );
  await p.screenshot({ path: folder + "restore.png" });
  const data = await p.evaluate(() => JSON.parse(localStorage.cosmic));
  assert.equal(data.cash, 500);
  assert.equal(data.story.streaks[1], 2);
  assert.equal(data.story.patrolScores[1], 75);
  assert.equal(data.story.patrolCounts[1], 2);
  assert.deepEqual(errors, []);
  console.log(
    "WebKit restored ring 2/9, 75 points, streak 2 and unchanged credits",
  );
} finally {
  await b.close();
}
