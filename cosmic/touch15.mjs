import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const dir = "artifacts/v19/" + (process.env.PASS || "live") + "/";
fs.mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ channel: "chrome", args: ["--enable-gpu"] });
const p = await b.newPage({
  viewport: { width: 844, height: 390 },
  hasTouch: true,
  isMobile: true,
  deviceScaleFactor: 1.5,
  recordVideo: { dir, size: { width: 844, height: 390 } },
});
const errors = [];
p.on("pageerror", (e) => {
  console.log(e);
  errors.push(e.message);
});
const tap = (s) => p.locator(s).first().tap({ timeout: 5000 }),
  snap = (n) => p.screenshot({ path: dir + n + ".png" }),
  wait = (t) => p.waitForTimeout(t);
const client = await p.context().newCDPSession(p);
async function fire(ms) {
  const r = await p.locator("#fire").boundingBox();
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: r.x + r.width / 2, y: r.y + r.height / 2, id: 1 }],
  });
  await wait(ms);
  await client.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
}
try {
  await p.goto(process.env.URL || "http://localhost:4174/");
  await p.waitForSelector("#fly");
  await wait(1800);
  await snap("home");
  await tap("#story");
  await wait(850);
  await snap("book");
  await tap("#begin");
  await p.evaluate(() => {
    window.ts = [];
    function frame(t) {
      ts.push(t);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
  await wait(3000);
  await snap("intro");
  await p.waitForSelector("#detour");
  await wait(1100);
  await tap("#weapon");
  await tap("#detour");
  await wait(2600);
  await tap("#mag");
  let phase = "",
    activated = false;
  for (let t = Date.now(); Date.now() - t < 120000;) {
    const [mode, a, msg, skill] = await p.evaluate(() => {
      let $ = (i) => document.getElementById(i),
        d = $("fiction").dataset;
      return [d.mode, d.action, $("tip").innerText, !$("skill").disabled];
    });
    if (phase !== mode + msg) {
      console.log(mode, a, msg);
      phase = mode + msg;
    }
    if (mode === "end") break;
    if (mode === "mission") {
      if (msg.includes("Approaching")) {
        await wait(150);
        continue;
      }
      if (a === "fire") {
        await snap(
          "target" +
            (await p.evaluate(
              () => JSON.parse(localStorage.cosmic).story.nodes[0],
            )),
        );
        await fire(1220);
      } else await tap("#" + a);
    } else if (mode === "choose") {
      await wait(680);
      await snap("power");
      await tap("[data-perk]");
    } else if (mode === "fight") {
      if (!activated && skill) {
        await tap("#skill");
        activated = true;
        await wait(180);
        await snap("boss");
      }
      if (a !== "fire") await tap("#" + a);
      else await fire(620);
    }
    await wait(140);
  }
  await p.waitForSelector("#advance", { timeout: 3000 });
  await wait(1200);
  await snap("result");
  const stats = await p.evaluate(() => {
    const d = ts
      .slice(1)
      .map((t, i) => t - ts[i])
      .sort((a, b) => a - b);
    return {
      fps: (1000 * d.length) / (ts.at(-1) - ts[0]),
      p95: d[Math.floor(d.length * 0.95)],
      over50: d.filter((x) => x > 50).length,
      frames: d.length,
      debug: document.querySelector("#debug").innerText,
      state: JSON.parse(localStorage.cosmic).story,
    };
  });
  console.log(stats);
  assert.equal(stats.state.cleared, 1);
  assert.equal(stats.state.allies, 1);
  assert.equal(activated, true);
  await tap("#advance");
  await wait(1000);
  await snap("second");
  await p.reload();
  await wait(1700);
  await tap("#story");
  await wait(500);
  await snap("continue");
  assert.equal(
    await p.locator('[data-ch="1"]').getAttribute("aria-pressed"),
    "true",
  );
  assert.deepEqual(errors, []);
  console.log("Touch, special, rescue, win and resume OK");
} catch (e) {
  await snap("error");
  throw e;
} finally {
  await p.close();
  await p.video().saveAs(dir + "play.webm");
  await b.close();
}
