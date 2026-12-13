import { chromium, webkit } from "playwright";
import fs from "node:fs";
const root = "artifacts/v23/" + (process.env.PASS || "run") + "/";
fs.mkdirSync(root, { recursive: true });
const b = await (process.env.WK
  ? webkit.launch()
  : chromium.launch({ channel: "chrome", args: ["--enable-gpu"] }));
const p = await b.newPage({
  viewport: { width: 844, height: 390 },
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 1.5,
  ...(process.env.RECORD
    ? { recordVideo: { dir: root, size: { width: 844, height: 390 } } }
    : {}),
});
const tap = (s) =>
    p
      .locator(s)
      .first()
      .tap({ timeout: 1200 })
      .catch(async (err) => {
        if (
          !(await p.locator("#novel").isVisible()) &&
          s !== "#skipScene" &&
          !(
            s === "#boost" &&
            (await p.locator('#fiction[data-mode="break"]').count())
          )
        )
          throw err;
      }),
  snap = (n) => p.screenshot({ path: root + n + ".png" }),
  wait = (t) => p.waitForTimeout(t);
let errors = [];
p.on("pageerror", (e) => {
  console.log(e);
  errors.push(e.message);
});
try {
  await p.addInitScript(
    (f) => {
      let raf = window.requestAnimationFrame.bind(window),
        start = performance.now();
      window.requestAnimationFrame = (fn) =>
        raf((t) => fn(start + (t - start) * f));
      window.framesLog = [];
      function track(t) {
        window.framesLog.push(t);
        raf(track);
      }
      raf(track);
    },
    Number(process.env.FAST || 1),
  );
  await p.goto(
    (process.env.URL || "http://localhost:4174/") +
      (process.env.ADVENTURE ? "#adventure" : ""),
  );
  await wait(2100);
  await snap("home");
  await tap("#story");
  await wait(240);
  await snap("book");
  if (!process.env.ADVENTURE) await tap("#begin");
  for (let i = 1; i <= Number(process.env.COUNT || 10); i++) {
    let last = "",
      shot = false,
      begin = Date.now(),
      rescued = false;
    await wait(300);
    await snap("intro" + i);
    while (Date.now() - begin < 320000) {
      if (await p.locator("#novel[open] [data-mod]").count()) {
        await snap("upgrade" + i + Date.now());
        await tap("[data-mod]");
        continue;
      }
      if (
        (await p.locator("#guide:visible").count()) &&
        (await p.locator("#guide").innerText()) === "◎ Auto route"
      ) {
        await tap("#guide");
        await snap("rings" + i);
        continue;
      }
      const [mode, a, msg, red, skill, advance] = await p.evaluate(() => {
        let $ = (i) => document.getElementById(i),
          d = $("fiction").dataset;
        return [
          d.mode,
          d.action,
          $("tip").innerText,
          $("tip").classList.contains("redAlert"),
          !$("skill").disabled,
          $("novel").open ? $("advance")?.innerText : null,
        ];
      });
      if (advance) {
        await p.keyboard.up("Space");
        console.log(
          i,
          advance,
          await p.evaluate(
            () => JSON.parse(localStorage.cosmic || "{}").story?.cleared,
          ),
        );
        await snap("result" + i);
        if (advance.includes("Try")) throw Error("lost");
        if (!process.env.ADVENTURE && i < Number(process.env.COUNT || 10))
          await tap("#advance");
        break;
      }
      if (last !== mode + msg) {
        console.log(i, mode, a, msg);
        last = mode + msg;
      }
      if (
        mode === "break" &&
        msg !== "" &&
        !fs.existsSync(root + "return" + i + ".png")
      ) {
        await wait(process.env.FAST ? 750 : 3800);
        await snap("return" + i);
      }
      if (
        a === "steer" &&
        msg.includes("gold") &&
        !fs.existsSync(root + "fork.png")
      )
        await snap("fork");
      if (msg.includes("captain") && !fs.existsSync(root + "captain.png"))
        await snap("captain");
      if (msg.includes("Cargo locked") && !fs.existsSync(root + "cargo.png"))
        await snap("cargo");
      if (a === "steer") {
        await wait(150);
        continue;
      }
      if (mode === "mission") {
        if (!rescued && (await p.locator("#detour:visible").count())) {
          rescued = true;
          await snap("mission" + i);
          await tap("#weapon");
          await tap("#detour");
          await wait(180);
          continue;
        }
        if (msg.includes("Pirate") || msg.includes("pirate"))
          await snap("pirate" + i);
        if (
          (msg.toLowerCase().includes("crate") ||
            msg.startsWith("Bolt to collect")) &&
          !fs.existsSync(root + "cave" + i + ".png")
        )
          await snap("cave" + i);
        if (process.env.PRECISION && msg.startsWith("Bolt to collect"))
          await wait(80);
        else if (msg.includes("Approaching")) await wait(110);
        else if (msg.includes("Route")) await tap("#guide");
        else if (a === "fire") {
          await p.keyboard.down("Space");
          await wait(310);
          await p.keyboard.up("Space");
        } else await tap("#" + a);
      } else if (mode === "choose") {
        await snap("choose" + i);
        await tap("[data-perk]");
      } else if (mode === "fight") {
        await p.keyboard.down("Space");
        if (!shot) {
          await wait(200);
          await snap("boss" + i);
          shot = true;
        }
        if (a !== "fire") await tap("#" + a);
        else if (red) await tap("#boost");
        else if (skill) await p.keyboard.press("KeyF");
      } else if ((mode === "intro" || mode === "reveal") && !process.env.RECORD)
        await tap("#skipScene");
      await wait(110);
    }
    if (Date.now() - begin >= 320000) throw Error("timeout");
  }
  console.log(
    await p.evaluate(() => {
      let a = framesLog.slice(100),
        d = a
          .slice(1)
          .map((v, i) => v - a[i])
          .sort((a, b) => a - b);
      return [
        (1000 * d.length) / (a.at(-1) - a[0]),
        d[Math.floor(d.length * 0.95)],
        JSON.parse(localStorage.cosmic || "{}").story,
      ];
    }),
  );
  if (errors.length) throw Error(errors.join());
} catch (e) {
  await snap("error");
  throw e;
} finally {
  await p.close();
  if (p.video()) await p.video().saveAs(root + "play.webm");
  await b.close();
}
