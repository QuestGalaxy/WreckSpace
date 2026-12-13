import fs from "node:fs";
import { webkit } from "playwright";
import assert from "node:assert/strict";
const b = await webkit.launch(),
  dir = "artifacts/v22/";
fs.mkdirSync(dir, { recursive: true });
try {
  const p = await b.newPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
  });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  await p.addInitScript(() => {
    window.voices = [];
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      window.ac = this.context;
      window.voices.push([this.context.currentTime, args[0] ?? 0]);
      return start.apply(this, args);
    };
  });
  const wait = (n) => p.waitForTimeout(n),
    tap = (s) => p.locator(s).first().tap({ timeout: 3800 });
  const snap = async (name) => {
    await wait(390);
    await p.screenshot({ path: dir + name + ".png" });
    console.log(
      name,
      await p.evaluate(() =>
        Array.from(
          document.querySelectorAll("button,dialog[open],label,article"),
        )
          .filter(
            (el) =>
              el.offsetWidth > 0 &&
              (el.scrollWidth > el.clientWidth + 3 ||
                (el.tagName === "DIALOG" &&
                  el.scrollHeight > el.clientHeight + 5)),
          )
          .map((el) => [
            el.id || el.innerText.slice(0, 12),
            el.scrollWidth - el.clientWidth,
            el.scrollHeight - el.clientHeight,
          ]),
      ),
    );
  };
  await p.goto(process.env.URL || "http://localhost:4174/");
  await wait(2050);
  await snap("home");
  await tap("#fleet");
  await snap("hangar");
  await tap("#refitBtn");
  await snap("upgrade");
  await tap("[data-fit='1']");
  assert.equal(
    await p.evaluate(() => JSON.parse(localStorage.cosmic).hangar.mods[0][1]),
    1,
  );
  await snap("refit");
  await tap("#refit form button");
  await tap("#back");
  await wait(450);
  await tap("#logbook");
  await snap("atlas");
  for (let i = 1; i < 5; i++) {
    await tap('[data-tab="' + i + '"]');
    await snap("tab" + i);
  }
  await tap("#atlas header>button");
  await tap("#story");
  await snap("book");
  await p.setViewportSize({ width: 667, height: 300 });
  await snap("smallBook");
  await tap("#begin");
  await wait(450);
  await tap("#skipScene");
  await wait(1750);
  await snap("mission");
  const get = () =>
    p.evaluate(() => [
      window.ac?.state,
      voices.length,
      voices.filter(([t, n]) => n - t > 0.01).length,
    ]);
  console.log("story", await get());
  assert.ok((await get())[2] > 1);
  await tap("#pause");
  await snap("pause");
  console.log("paused", await get());
  assert.equal((await get())[0], "suspended");
  await tap("#music");
  await tap("#resume");
  await wait(800);
  const silent = await get();
  await wait(850);
  assert.equal((await get())[2], silent[2]);
  await tap("#pause");
  await tap("#music");
  await tap("#sound");
  await tap("#resume");
  await wait(1300);
  console.log("music only", await get());
  assert.ok((await get())[2] > silent[2]);
  await p.setViewportSize({ width: 844, height: 390 });
  await wait(300);
  if (!(await p.isVisible("#menu"))) await tap("#pause");
  await snap("largePause");
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
