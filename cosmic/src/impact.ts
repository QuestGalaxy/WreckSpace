import { Vector3 as V } from "three";
import type { Game } from "./game";
import type { View } from "./render";
import { note } from "./audio";

export class Impact {
  center = new V();
  last = -Infinity;
  pulse = -Infinity;
  dodge = -Infinity;
  chain = 0;
  counterUntil = -Infinity;
  heavy = false;
  private soundAt = -Infinity;
  private dashAt = -Infinity;
  startDash(now: number) {
    this.dashAt = now;
  }
  evade(g: Game) {
    if (!g.dash || g.elapsed - this.dashAt > 0.42) return false;
    this.dashAt = -Infinity;
    this.dodge = g.elapsed;
    this.counterUntil = g.elapsed + 2.5;
    g.boost = 0;
    note(490, 1480, 0.32, 0.12, "triangle");
    return true;
  }
  hit(g: Game, p: V, heavy = false) {
    const now = g.elapsed;
    if (now - this.last > 1.2) this.chain = 0;
    this.chain += heavy ? 2 : 1;
    const burst = this.chain >= 6 || now < this.counterUntil;
    this.counterUntil = -Infinity;
    if (burst) {
      this.chain = 0;
      this.pulse = now;
      g.rumble = Math.max(g.rumble, 0.095);
      note(145, 32, 0.29, 0.18, "triangle");
      if (g.vibration) navigator.vibrate?.(18);
    }
    if (now - this.soundAt > 0.075 || burst) {
      this.soundAt = now;
      note(
        heavy ? 173 : 335 + this.chain * 42,
        heavy ? 42 : 118,
        heavy ? 0.19 : 0.085,
        heavy ? 0.11 : 0.066,
        "triangle",
      );
    }
    this.last = now;
    this.heavy = heavy;
    this.center.copy(p);
    g.contact = 0.17;
    return burst;
  }
  label(now: number) {
    if (now - this.dodge < 0.92) return "PERFECT";
    if (now < this.counterUntil) return "CRIT READY";
    if (now - this.pulse < 0.48) return "CRITICAL";
    return now - this.last < 1.2 && this.chain ? "◆ " + this.chain + "/6" : "";
  }
  draw(g: Game, view: View, reduced: boolean) {
    const age = g.elapsed - this.last;
    const crit = g.elapsed - this.pulse < 0.22;
    const u = age / (crit ? 0.29 : this.heavy ? 0.22 : 0.135);
    if (u >= 1) return;
    const m = crit ? "hot" : this.heavy ? "amber" : "aqua";
    view.lights.addOne(this.center, m, crit ? 6 : 3, 0, (1 - u) * 0.62);
    if (reduced) return;
    const count = crit ? 24 : this.heavy ? 14 : 8;
    const offset = new V(),
      rotation = g.rot;
    for (let j = 0; j < count; j++) {
      const a = (2 * Math.PI * j) / count + this.last;
      const r =
        (0.45 + u * (crit ? 4.8 : this.heavy ? 2.9 : 1.6)) * (j % 2 ? 0.74 : 1);
      offset
        .set(Math.cos(a) * r, Math.sin(a) * r, 0.35 + u * (1 + (j % 3)))
        .applyQuaternion(rotation)
        .add(this.center);
      view.cubes.addOne(
        offset,
        j % 3 ? m : "ice",
        (0.13 + (crit ? 0.15 : 0.045)) * (1 - u),
        a + u * 4,
        1.3,
      );
    }
  }
}
