import { webkit } from "playwright";
import assert from "node:assert/strict";
const b = await webkit.launch();
try {
  const p = await b.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 844, height: 390 },
  });
  await p.addInitScript(() => {
    localStorage.setItem(
      "cosmic",
      JSON.stringify({ music: true, sound: false }),
    );
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (...args) {
      if (args[0] === this.context.destination) {
        const meter = (window.meter = this.context.createAnalyser());
        meter.fftSize = 2048;
        connect.call(this, meter);
        connect.call(meter, this.context.destination);
        return args[0];
      }
      return connect.apply(this, args);
    };
  });
  await p.goto(process.env.URL || "https://wreckspace-arcade.vercel.app/");
  const tap = (id) => p.locator("#" + id).tap({ timeout: 5000 });
  await p.waitForTimeout(2000);
  await tap("story");
  await tap("begin");
  await p.waitForTimeout(650);
  await tap("skipScene");
  async function measure(label) {
    await p.waitForTimeout(850);
    const stats = await p.evaluate(async () => {
      const samples = new Float32Array(meter.fftSize);
      let peak = 0,
        sum = 0,
        windows = 0;
      for (let i = 0; i < 24; i++) {
        meter.getFloatTimeDomainData(samples);
        let loud = false;
        for (const x of samples) {
          peak = Math.max(peak, Math.abs(x));
          sum += x * x;
          if (Math.abs(x) > 0.001) loud = true;
        }
        if (loud) windows++;
        await new Promise((r) => setTimeout(r, 55));
      }
      return {
        peak,
        rms: Math.sqrt(sum / (24 * samples.length)),
        windows,
        state: meter.context.state,
      };
    });
    console.log(label, stats);
    assert.equal(stats.state, "running");
    assert.ok(stats.rms > 0.001 && stats.peak < 1);
  }
  await measure("story music only");
  await tap("pause");
  await p.waitForTimeout(300);
  await tap("resume");
  await measure("music after resume");
} finally {
  await b.close();
}
