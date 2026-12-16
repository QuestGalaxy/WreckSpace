import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
const url = process.env.URL || "http://localhost:4174/";
for (const engine of [chromium, webkit]) {
  const b = await engine.launch(
    engine === chromium ? { channel: "chrome", args: ["--enable-gpu"] } : {},
  );
  try {
    const p = await b.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 800, height: 450 },
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(url);
    await p.locator("#routes").tap({ timeout: 8000 });
    await p.locator('#routeMenu a[href="/prime.html"]').tap();
    await p.locator("#boss").waitFor({ timeout: 6000 });
    for (const kind of ["Magma", "Çekim", "Altın", "Titan"]) {
      await p.locator("#round").tap();
      await p.waitForFunction(
        (k) => document.querySelector("#round").textContent.includes(k),
        kind,
        { timeout: 2500 },
      );
    }
    if (engine === chromium) {
      const d = await p.context().newCDPSession(p);
      const pos = async (id, i) => {
        const r = await p.locator(id).boundingBox();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2, id: i };
      };
      const a = await pos("#fire", 1),
        s = await pos("#stick", 2);
      const send = (type, ...touchPoints) =>
        d.send("Input.dispatchTouchEvent", { type, touchPoints });
      const center = async () => (await p.locator("#aim").boundingBox()).x;
      const before = await center();
      await send("touchStart", a, s);
      await send(
        "touchMove",
        { ...a, x: a.x - 32, y: a.y - 12 },
        { ...s, x: s.x + 28 },
      );
      await p.waitForTimeout(1150);
      assert.ok((await center()) < before - 70);
      assert.match(await p.locator("#round").innerText(), /100%/);
      await p.screenshot({ path: "artifacts/v7/prime/aim.png" });
      await send("touchEnd");
      await p.waitForTimeout(200);
      assert.match(await p.locator("#round").innerText(), /Titan 0%/);
      await send("touchStart", a);
      await p.waitForTimeout(420);
      await send("touchCancel");
      await p.waitForTimeout(230);
      assert.match(await p.locator("#round").innerText(), /Titan 0%/);
    }
    await p.locator("#round").tap();
    await p.locator("#pause").tap();
    await p.locator("#resume").tap();
    await p.locator("#pause").tap();
    await p.locator("#reset").tap();
    await p.waitForTimeout(280);
    assert.equal(await p.locator("#hp").innerText(), "100");
    assert.deepEqual(errors, []);
    console.log(
      engine.name(),
      "800 × 450 • launch, ammo, pause, resume, reset",
      engine === chromium ? "• two fingers, drag, charge, cancel" : "",
    );
  } finally {
    await b.close();
  }
}
