import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const url = process.env.URL || "http://localhost:4174/";
const dir = "artifacts/v39/" + (process.env.PASS || "local");
fs.mkdirSync(dir, { recursive: true });
for (const tablet of [false, true]) {
  const b = tablet
    ? await webkit.launch()
    : await chromium.launch({ channel: "chrome", args: ["--enable-gpu"] });
  try {
    const p = await b.newPage({
      viewport: tablet
        ? { width: 1024, height: 768 }
        : { width: 1920, height: 1080 },
      hasTouch: tablet,
      isMobile: tablet,
    });
    p.setDefaultTimeout(12000);
    const errors = [];
    p.on("pageerror", (e) => {
      console.log(e);
      errors.push(e.message);
    });
    p.on("console", (m) => {
      if (
        /GL_INVALID|Shader Error|VALIDATE_STATUS|WebGL.*error/.test(m.text())
      ) {
        errors.push(m.text());
        console.log(m.text().slice(0, 200));
      }
    });
    const wait = (t) => p.waitForTimeout(t),
      press = (k) => p.keyboard.press(k),
      snap = async (name) => {
        await wait(330);
        await p.screenshot({ path: dir + "/" + name + ".png" });
      };
    const click = async (s) => {
      const l = p
        .locator(s.startsWith("#") ? s : '[data-act="' + s + '"]')
        .first();
      await (tablet ? l.tap() : l.click());
    };
    if (!tablet)
      await p.addInitScript(() => {
        window.buttons = Array.from({ length: 17 }, () => ({ pressed: false }));
        Object.defineProperty(navigator, "getGamepads", {
          value: () => [
            {
              mapping: "standard",
              buttons: window.buttons,
              id: "DualSense",
              axes: [0, 0, 0, 0],
            },
          ],
        });
      });
    await p.goto(url);
    await wait(1800);
    await click("#fly");
    await p.waitForSelector("#pace");
    await wait(360);
    assert.equal(await p.isVisible("#stick"), tablet);
    await snap(tablet ? "tablet" : "desktop");
    if (tablet) {
      await click("#navMap");
      await click("page-1");
      await snap("tabletmap");
      await p.setViewportSize({ width: 768, height: 1024 });
      await click("page-3");
      await snap("portrait");
      await click("exit");
      await click("#manage");
      await click("page-5");
      await click("exit");
      await p.setViewportSize({ width: 1024, height: 768 });
      await wait(420);
      await click("#pause");
      await click("#customize");
      await snap("touch-settings");
      await click("#done");
      await click("#resume");
      assert.ok(await p.isVisible("#fire"));
    } else {
      await click("#pace");
      await click("#pace");
      await p.mouse.move(960, 540);
      await p.mouse.down();
      await p.waitForFunction(
        () => JSON.parse(localStorage.cosmic).colony.legacy.sequence > 0,
      );
      await p.mouse.up();
      console.log(
        "Pointer lock",
        await p.evaluate(() => !!document.pointerLockElement),
      );
      await press("Tab");
      await p.waitForSelector("#bridge .relic");
      await click("favorite-1");
      await snap("loot");
      assert.equal(
        await p.locator("[data-act=favorite-1]").innerText(),
        "★ Locked",
      );
      await click("page-1");
      await snap("map");
      await click("route-0");
      await wait(340);
      await press("3");
      await wait(250);
      await press("c");
      await snap("cockpit");
      await press("c");
      await press("Escape");
      await click("#customize");
      await snap("settings");
      await p.locator("#tuning select").first().selectOption("Advanced");
      await p.locator("#tuning select").nth(2).selectOption("Ultra");
      const scan = p
        .locator("#tuning label")
        .filter({ hasText: "Scan" })
        .locator("button");
      await scan.click();
      await press("x");
      assert.equal(await scan.innerText(), "X");
      await click("#done");
      await p.selectOption("#fps", "120");
      await click("#resume");
      await p.keyboard.down("w");
      await p.keyboard.down("a");
      await p.keyboard.down("Space");
      await wait(650);
      await p.keyboard.up("w");
      await p.keyboard.up("a");
      await p.keyboard.up("Space");
      await press("Shift");
      await snap("boost");
      const button = async (i) => {
        await p.evaluate((i) => (window.buttons[i].pressed = true), i);
        await wait(200);
        await p.evaluate((i) => (window.buttons[i].pressed = false), i);
        await wait(210);
      };
      await button(5);
      assert.match(await p.innerText("#bindings"), /R2/);
      await button(9);
      await p.waitForSelector("#menu");
      await button(1);
      await p.setViewportSize({ width: 3440, height: 1440 });
      await wait(320);
      await snap("wide");
      assert.equal(
        await p.evaluate(() => document.querySelector("canvas").width),
        3440,
      );
      console.log(
        "Buffer",
        await p.evaluate(() => document.querySelector("canvas").width),
        await p.locator("#debug").textContent(),
      );
      await press("m");
      await p.waitForSelector("#bridge");
      await click("exit");
      const download = p.waitForEvent("download");
      await press("p");
      assert.equal((await download).suggestedFilename(), "WreckSpace.png");
      await press("Escape");
      await click("#resume");
    }
    assert.deepEqual(errors, []);
    console.log(tablet ? "Tablet OK" : "Desktop OK");
  } finally {
    await b.close();
  }
}
