import { chromium } from "playwright";
import fs from "node:fs";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 800, height: 450 },
    deviceScaleFactor: 1,
  });
  p.on("pageerror", console.error);
  await p.goto(fs.readFileSync("artifacts/url.txt", "utf8"));
  await p.waitForSelector("#region:not(:empty)");
  await p.keyboard.press("Enter");
  const data = await p.evaluate(async () => {
    const gl = document.querySelector("canvas").getContext("webgl2");
    const gpu = gl.getParameter(
      gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL,
    );
    const f = [],
      start = performance.now();
    let prev;
    await new Promise((done) => {
      const frame = (now) => {
        if (prev) f.push(now - prev);
        prev = now;
        if (now - start > 15000) done();
        else requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
    f.sort((a, b) => a - b);
    return {
      gpu,
      frames: f.length,
      medianFPS: 1000 / f[Math.floor(f.length / 2)],
      p95: f[Math.floor(f.length * 0.95)],
      over50: f.filter((t) => t > 50).length,
      quality: document.querySelector("#debug").textContent,
      finalWidth: gl.canvas.width,
    };
  });
  console.log(JSON.stringify(data, null, 2));
} finally {
  await browser.close();
}
