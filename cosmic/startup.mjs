import { evidence, gameURL } from "./evidence.mjs";
import { chromium } from "playwright";
import fs from "node:fs";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-gpu"],
});
try {
  const output = [];
  for (let pass = 0; pass < 3; pass++) {
    const p = await browser.newPage({
      viewport: { width: 844, height: 390 },
      deviceScaleFactor: 1.5,
    });
    await p.addInitScript(() => {
      window.timeline = { longFrames: [], raf: [] };
      const obs = new PerformanceObserver((l) =>
        l.getEntries().forEach((x) =>
          timeline.longFrames.push({
            start: x.startTime,
            duration: x.duration,
            scripts: x.scripts.map((s) => [
              s.invoker,
              s.sourceFunctionName,
              s.duration,
              s.sourceCharPosition,
            ]),
          }),
        ),
      );
      obs.observe({ type: "long-animation-frame", buffered: true });
      function frame(now) {
        if (timeline.raf.length < 25) {
          timeline.raf.push([
            now,
            !!document.querySelector("#region")?.textContent,
          ]);
          requestAnimationFrame(frame);
        }
      }
      requestAnimationFrame(frame);
    });
    await p.goto(gameURL());
    await p.waitForSelector("#region:not(:empty)");
    await p.waitForTimeout(1250);
    output.push(await p.evaluate(() => timeline));
    await p.close();
  }
  fs.writeFileSync(evidence + "startup.json", JSON.stringify(output, null, 2));
  for (const x of output)
    console.log(JSON.stringify(x.longFrames).slice(0, 450));
} finally {
  await browser.close();
}
