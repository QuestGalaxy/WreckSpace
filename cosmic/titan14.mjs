import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const dir = "artifacts/v22/" + (process.env.PASS || "try") + "/";
fs.mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ channel: "chrome", args: ["--enable-gpu"] });
const p = await b.newPage({
  viewport: { width: 844, height: 390 },
  deviceScaleFactor: 1.5,
  isMobile: true,
  hasTouch: true,
  ...(process.env.RECORD
    ? { recordVideo: { dir, size: { width: 844, height: 390 } } }
    : {}),
});
const d = await p.context().newCDPSession(p),
  err = [];
p.on("pageerror", (e) => {
  err.push(e.message);
  console.log(e);
});
p.on("console", (e) => {
  if (e.type() === "error") console.log(e.text());
});
const tap = (s) => p.locator(s).first().tap({ timeout: 3500 }),
  snap = (n) => process.env.NO_CAPTURE ? undefined : p.screenshot({ path: dir + n + ".png" }),
  wait = (t) => p.waitForTimeout(t);
const point = async (s, id, offset = 0) => {
  let r = await p.locator(s).boundingBox();
  return { x: r.x + r.width / 2 + offset, y: r.y + r.height / 2, id };
};
const touch = (type, touchPoints) =>
  d.send("Input.dispatchTouchEvent", { type, touchPoints });
try {
  await p.goto((process.env.URL || "http://localhost:4174/") + "#titan");
  await wait(2100);
  await snap("home");
  await tap("#story");
  await wait(430);
  await snap("perks");
  await tap('[data-perk="3"]');
  await wait(1250);
  await snap("reveal");
  await p.waitForFunction(
    () => document.querySelector("#fiction").dataset.mode === "fight",
  );
  await p.evaluate(() => {
    window.ts = [];
    function frame(t) {
      ts.push(t);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
  await snap("start");
  const finger = await point("#fire", 1);
  let last = "",
    down = false,
    seen = new Set(),
    index = 0,
    nextSwap = 0,
    dirSign = 1;
  for (let start = Date.now(); Date.now() - start < 68000;) {
    const [mode, a, msg, name, special] = await p.evaluate(() => {
      const f = document.querySelector("#fiction");
      return [
        f.dataset.mode,
        f.dataset.action,
        document.querySelector("#tip").innerText,
        document.querySelector("#missionLabel").innerText,
        !document.querySelector("#skill").disabled,
      ];
    });
    if (mode + msg !== last) {
      last = mode + msg;
      console.log(name, mode, a, msg);
    }
    if (mode === "end" || mode === "lost") break;
    if (
      mode === "fight" &&
      process.env.SWAP &&
      Date.now() >= nextSwap &&
      index < 7 &&
      a === "fire"
    ) {
      if (down) {
        await touch("touchEnd", []);
        down = false;
      }
      if (index) await tap("#weapon");
      await wait(100);
      const title = await p.locator("#weapon").innerText();
      assert.ok(
        title.startsWith(
          ["Pulse", "Heavy", "Scatter", "Thunder", "Frost", "Nova", "Gravity"][
            index
          ],
        ),
      );
      console.log("Equipped", title);
      index++;
      nextSwap = Date.now() + 2200;
    }
    if (name.includes("left") && !seen.has(name)) {
      seen.add(name);
      await snap("escort-" + name.split(" ")[0]);
    }
    if (index && nextSwap - Date.now() < 1200 && !seen.has(index)) {
      seen.add(index);
      await snap("gun" + index);
    }
    if (mode === "fight" && !down) {
      await touch("touchStart", [finger]);
      down = true;
    }
    if ((mode === "fight" && msg.includes("Dodge")) || msg.includes("circle")) {
      const stick = await point("#stick", 2, dirSign * 31);
      stick.y -= dirSign * 22;
      await touch("touchStart", [finger, stick]);
      await wait(430);
      await touch("touchEnd", []);
      down = false;
      dirSign *= -1;
    } else if (mode === "fight" && (a !== "fire" || special)) {
      await touch("touchEnd", []);
      down = false;
      await tap(a === "fire" ? "#skill" : "#" + a);
    }
    const key =
      mode === "break"
        ? "break"
        : msg.includes("dive")
          ? "through"
          : name.includes("Right")
            ? "split"
            : name.includes("Heart")
              ? "heart"
              : msg.includes("circle")
                ? "warning"
                : "hit";
    if (!seen.has(key)) {
      seen.add(key);
      await wait(key === "through" ? 650 : 240);
      await snap(key);
    }
    await wait(110);
  }
  await snap("result");
  console.log(
    await p.evaluate(() => {
      let f = ts
        .slice(1)
        .map((t, i) => t - ts[i])
        .sort((a, b) => a - b);
      return {
        fps: (1000 * f.length) / (ts.at(-1) - ts[0]),
        p95: f[Math.floor(f.length * 0.95)],
        over50: f.filter((v) => v > 50).length,
        debug: document.querySelector("#debug").innerText,
      };
    }),
  );
  assert.equal(await p.locator("#fiction").getAttribute("data-mode"), "end");
  if (process.env.SWAP) assert.equal(index, 7);
  assert.deepEqual(err, []);
} finally {
  await p.close();
  if (p.video()) await p.video().saveAs(dir + "play.webm");
  await b.close();
}
