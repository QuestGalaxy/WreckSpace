import { chromium } from "playwright";
const b = await chromium.launch({ channel: "chrome", args: ["--enable-gpu"] });
const p = await b.newPage({
  viewport: { width: 844, height: 390 },
  deviceScaleFactor: 1.5,
});
p.on("pageerror", console.error);
p.on("console", (a) => {
  if (a.type() === "error") console.log(a.text());
});
await p.goto("http://localhost:5173");
await p.waitForFunction(() => window.startAt);
await p.keyboard.press("Enter");
for (let z of process.argv.slice(2)) {
  await p.evaluate((z) => startAt(+z), z);
  await p.waitForTimeout(350);
  if (z == -130) {
    await p.mouse.move(400, 200);
    await p.mouse.down();
    await p.waitForTimeout(1450);
  }
  if (z == -265) {
    await p.keyboard.press("e");
    await p.waitForTimeout(430);
  }
  console.log(
    await p.evaluate(() => [
      read().bodies.map((a) => a.cells.size),
      read().broken,
      read().hold.items.length,
      read().drops.length,
      document.querySelector("#debug").innerText,
    ]),
  );
  await p.screenshot({ path: "artifacts/dev" + z + ".png" });
  await p.mouse.up();
}
await b.close();
