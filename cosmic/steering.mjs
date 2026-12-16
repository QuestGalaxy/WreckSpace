import { evidence, gameURL } from "./evidence.mjs";
import { chromium } from "playwright";

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-gpu"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 844, height: 390 },
    deviceScaleFactor: 1.5,
    isMobile: true,
    hasTouch: true,
    recordVideo: { dir: evidence + "raw", size: { width: 844, height: 390 } },
  });
  const client = await p.context().newCDPSession(p);
  await p.goto(gameURL());
  await p.waitForSelector("#region:not(:empty)");
  const wait = (n) => p.waitForTimeout(n);
  const center = async (id, n) => {
    const b = await p.locator(id).boundingBox();
    return { id: n, x: b.x + b.width / 2, y: b.y + b.height / 2 };
  };
  const stick = await center("#stick", 1),
    fire = await center("#fire", 2);
  const send = (type, touchPoints) =>
    client.send("Input.dispatchTouchEvent", { type, touchPoints });
  await p.touchscreen.tap(380, 220);
  await wait(550);
  await send("touchStart", [stick]);
  await send("touchMove", [{ ...stick, x: stick.x - 16 }]);
  await wait(820);
  await send("touchEnd", []);
  await wait(290);
  await send("touchStart", [stick, fire]);
  await send("touchMove", [{ ...stick, x: stick.x + 12 }, fire]);
  await wait(970);
  await send("touchEnd", []);
  await wait(700);
  await p.locator("#boost").tap();
  await wait(1450);
  const v = p.video();
  await p.context().close();
  await v.saveAs(evidence + "raw/steer.webm");
} finally {
  await browser.close();
}
