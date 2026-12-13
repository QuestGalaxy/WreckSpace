import { el } from "./input";
import type { Game } from "./game";
import { Vector3 as V } from "three";
const radar = el("radar") as HTMLCanvasElement,
  ctx = radar.getContext("2d")!;
const p = new V();
export function hudTools(g: Game) {
  const v = g.voyage;
  el("flightTools").hidden = radar.hidden = !v.free || v.trial;
  el("endTrial").hidden = !v.trial;
  if (!v.free || v.trial) return;
  for (const k of ["auto", "lock"] as const)
    el(k).setAttribute("aria-pressed", String(v[k]));
  ctx.clearRect(0, 0, 160, 160);
  const q = g.rot.invert();
  function dot(pos: V, color: string, r: number) {
    p.copy(pos).sub(g.pos).applyQuaternion(q);
    if (p.lengthSq() > 65 ** 2) return;
    ctx.beginPath();
    ctx.arc(80 + p.x, 80 + p.z, r, 0, 7);
    ctx.fillStyle = color;
    ctx.fill();
  }
  for (const b of g.bodies)
    if (b.cells.size) dot(b.p, b.fixed ? "#a6acde" : "#ffa33d", 4);
  for (const a of g.drops) dot(a.p, "#40ffcb", 1.8);
  if (!v.saved && !v.outer) dot(v.capsule, "#bcff28", 6);
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.moveTo(80, 69);
  ctx.lineTo(87, 87);
  ctx.lineTo(80, 84);
  ctx.lineTo(73, 87);
  ctx.fill();
}
export function helm(game: () => Game) {
  el("auto").onclick = () => {
    const v = game().voyage;
    v.lock = false;
    v.auto = !v.auto;
    v.cruise = 1;
  };
  el("lock").onclick = () => {
    const v = game().voyage;
    v.auto = false;
    v.lock = !v.lock;
    v.cruise = 0;
  };
  el("base").onclick = () => {
    const g = game();
    g.voyage.jump(g, 3);
    g.voyage.auto = true;
  };
  for (const id of ["up", "down"]) {
    const b = el(id);
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId);
      game().voyage.lift = id === "up" ? 1 : -1;
    };
    b.onpointerup =
      b.onpointercancel =
      b.onlostpointercapture =
        () => (game().voyage.lift = 0);
  }
  el("endTrial").onclick = () => exitTrial();
}
export function exitTrial() {
  sessionStorage.setItem("trialReturn", "1");
  location.reload();
}
