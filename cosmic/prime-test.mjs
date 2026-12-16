import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const root = "artifacts/v7/prime/" + (process.env.PASS || "first") + "/";
fs.mkdirSync(root, { recursive: true });
const b = await chromium.launch({
  channel: "chrome",
  args: [
    "--enable-gpu",
    "--enable-precise-memory-info",
    "--disable-renderer-backgrounding",
  ],
});
try {
  const p = await b.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 1.5,
    ...(process.env.RECORD
      ? { recordVideo: { dir: root, size: { width: 844, height: 390 } } }
      : {}),
  });
  const c = await p.context().newCDPSession(p),
    errors = [];
  p.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  p.on("console", (m) => {
    if (m.text().startsWith("timing")) console.log(m.text());
    if (m.type() === "error") {
      errors.push(m.text());
      console.log(m.text().slice(0, 400));
    }
  });
  await p.goto((process.env.URL || "http://localhost:4174/") + "prime.html");
  await p.waitForSelector("#boss", { timeout: 6500 });
  const snap = async (tag) => {
    if (!process.env.METRICS) await p.screenshot({ path: root + tag + ".png" });
    console.log(
      tag,
      await p.locator("#region").innerText(),
      await p.locator("#hp").innerText(),
      await p.locator("#tip").textContent(),
    );
  };
  await snap("opening");
  if (process.env.CARD) {
    await p.locator("#mods").tap();
    const cards = await p
      .locator("#cards button")
      .evaluateAll((xs) => xs.map((x) => x.dataset.power));
    console.log(cards);
    await p
      .locator("#cards button")
      .nth(Math.max(0, cards.indexOf("triple")))
      .tap();
    await p.waitForTimeout(250);
  }
  const pos = async (id, k) => {
    const r = await p.locator("#" + id).boundingBox();
    return { id: k, x: r.x + r.width / 2, y: r.y + r.height / 2 };
  };
  const fire = await pos("fire", 1),
    stick = await pos("stick", 2);
  const dispatch = (type, touchPoints) =>
    c.send("Input.dispatchTouchEvent", { type, touchPoints });
  const begin = () => dispatch("touchStart", [fire]),
    end = () => dispatch("touchEnd", []);
  await p.evaluate(() => {
    window.trace = [];
    window.slow = [];
    window.frameGaps = [];
    if (
      PerformanceObserver.supportedEntryTypes.includes("long-animation-frame")
    )
      new PerformanceObserver((list) => {
        for (const e of list.getEntries())
          slow.push([
            Math.round(e.startTime),
            Math.round(e.duration),
            e.scripts.map((s) => [
              s.sourceFunctionName,
              Math.round(s.duration),
            ]),
          ]);
      }).observe({ type: "long-animation-frame" });
    let prev;
    function step(t) {
      if (prev) trace.push(t - prev);
      if (prev && t - prev > 34)
        frameGaps.push([
          Math.round(t),
          Math.round(t - prev),
          document.querySelector("#tName").textContent,
          document.querySelector("#health").value,
        ]);
      prev = t;
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  });
  const startedAt = Date.now();
  const stress = Number(process.env.STRESS || 0);
  let flights = 0;
  do {
    await begin();
    const time = Date.now(),
      seen = new Set();
    let dodged = false,
      last = -1,
      side = 1;
    while (Date.now() - time < 125000) {
      const s = await p.evaluate(() => ({
        tag: document.querySelector("#tName").innerText[0],
        health: document.querySelector("#health").value,
        warn: document.querySelector("#tip").classList.contains("danger"),
        sale: document.querySelector("#sale").open,
      }));
      if (s.sale) break;
      if (stress && s.tag === "1" && s.health < 0.26) {
        await end();
        await p.locator("#pause").tap();
        await p.locator("#reset").tap();
        if (Date.now() - time >= stress * 1000) break;
        await begin();
        dodged = false;
        continue;
      }
      if (s.tag === "5" && !seen.has("dock")) {
        seen.add("dock");
        await end();
        await p.waitForTimeout(850);
        await snap("port");
        await dispatch("touchStart", [stick]);
        await dispatch("touchMove", [{ ...stick, x: stick.x - 38 }]);
        await p.waitForTimeout(500);
        await end();
      }
      if (
        s.health <= 0.45 &&
        s.health > 0.25 &&
        !seen.has(s.tag + "split") &&
        s.tag !== "5"
      ) {
        seen.add(s.tag + "split");
        await p.waitForTimeout(700);
        await snap(s.tag + "split");
      }
      const tag =
        s.tag +
        (s.health == 0
          ? "burst"
          : s.health > 0.87
            ? "start"
            : s.health > 0.53
              ? "cut"
              : s.health > 0.22
                ? "half"
                : "core");
      if (!seen.has(tag)) {
        seen.add(tag);
        if (tag.endsWith("start") && tag !== "1start" && !process.env.METRICS)
          await p.waitForTimeout(540);
        await snap(tag);
      }
      if (s.warn && !dodged) {
        dodged = true;
        if (!seen.has("alert" + s.tag)) {
          seen.add("alert" + s.tag);
          await snap("alert" + s.tag);
        }
        await dispatch("touchStart", [fire, stick]);
        await dispatch("touchMove", [
          fire,
          {
            ...stick,
            x: stick.x + (Number(s.tag) % 2 === 0 ? 0 : 34 * side),
            y: stick.y + (Number(s.tag) % 2 === 0 ? 31 * side : 0),
          },
        ]);
        await p.waitForTimeout(650);
        side *= -1;
        await end();
        await begin();
      }
      if (!s.warn) dodged = false;
      if (s.tag === "3" && Date.now() - last > 9450) {
        last = Date.now();
        await end();
        await p.locator("#mag").tap();
        await begin();
      }
      await p.waitForTimeout(90);
    }
    if (!seen.has("dock") && !stress) await end();
    await snap("finish");
    console.log("duration", (Date.now() - time) / 1000);
    console.log(
      await p.evaluate(() => {
        console.info("timing", JSON.stringify({ frames: frameGaps, slow }));
        const a = trace.splice(0).sort((x, y) => x - y);
        return {
          heap: performance.memory?.usedJSHeapSize,
          median: a[Math.floor(a.length * 0.5)],
          fps: (a.length * 1000) / a.reduce((x, y) => x + y),
          p95: a[Math.floor(0.95 * a.length)],
          max: a.at(-1),
          over50: a.filter((x) => x > 50).length,
        };
      }),
    );
    if (stress) break;
    assert.ok(await p.locator("#sale").isVisible());
    console.log(await p.locator("#summary").innerText());
    await p.locator("#sell").tap();
    await p.waitForTimeout(400);
    const cash = await p.locator("#cash").innerText();
    console.log(++flights, cash);
    if (Date.now() - startedAt < Number(process.env.SOAK || 0) * 1000) continue;
    await p.reload();
    await p.waitForSelector("#boss");
    assert.equal(await p.locator("#cash").innerText(), cash);
    console.log("reload", cash);
    break;
  } while (true);
  assert.deepEqual(errors, []);
  await p.close();
  if (p.video()) await p.video().saveAs(root + "play.webm");
} finally {
  await b.close();
}
