import assert from "node:assert/strict";
import { chromium } from "playwright";
const b = await chromium.launch({ channel: "chrome", args: ["--enable-gpu"] });
try {
  for (const sound of [true, false, true, false]) {
    const p = await b.newPage({
      viewport: { width: 844, height: 390 },
      deviceScaleFactor: 1.5,
      isMobile: true,
      hasTouch: true,
    });
    await p.addInitScript((sound) => {
      localStorage.setItem("cosmic", JSON.stringify({ sound }));
      window.logs = [];
      new PerformanceObserver((l) =>
        l
          .getEntries()
          .forEach((e) =>
            logs.push([
              e.startTime,
              e.duration,
              e.scripts.map((s) => [
                s.invoker,
                s.sourceFunctionName,
                s.duration,
                s.sourceCharPosition,
              ]),
            ]),
          ),
      ).observe({ type: "long-animation-frame" });
      for (const type of [
        "pointerdown",
        "touchstart",
        "pointerup",
        "fullscreenchange",
      ])
        document.addEventListener(
          type,
          () => logs.push([type, performance.now()]),
          true,
        );
      window.AudioContext = class extends AudioContext {
        constructor() {
          const t = performance.now();
          super();
          window.testContext = this;
          logs.push(["audio", t, performance.now() - t]);
        }
      };
    }, sound);
    await p.goto("http://localhost:4174/titans.html");
    await p.waitForSelector("#boss");
    assert.equal(
      await p.evaluate(() => window.testContext?.state),
      sound ? "suspended" : undefined,
    );
    const box = await p.locator("#fire").boundingBox();
    const c = await p.context().newCDPSession(p);
    await c.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: box.x + 20, y: box.y + 20, id: 1 }],
    });
    await p.waitForTimeout(650);
    await c.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await p.waitForTimeout(400);
    assert.equal(
      await p.evaluate(() => window.testContext?.state),
      sound ? "running" : undefined,
    );
    console.log(sound, JSON.stringify(await p.evaluate(() => logs)));
    await p.close();
  }
} finally {
  await b.close();
}
