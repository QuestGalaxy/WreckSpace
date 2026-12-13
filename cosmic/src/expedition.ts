import { Vector3 as V } from "three";
import type { Game } from "./game";
import type { View } from "./render";
import { note } from "./audio";
export const traits = [
  ["Overdrive", "Fire 40% faster", "»"],
  ["Chain Reaction", "Critical hits trigger secondary blasts", "✦"],
  ["Super Magnet", "Double cache reach and crate range", "◎"],
  ["Cryo Core", "Freeze enemies with every sixth hit", "❄"],
  ["Explosive Cubes", "Blast nearby ships on impact", "✹"],
  ["Twin Drones", "Two wingmen fire with you", "◆"],
  ["Regeneration", "Recover 2 shield per second", "✚"],
  ["Black Hole", "Pull enemies together on impact", "◉"],
];
export function draft(owned: number[], random = Math.random) {
  const pool = traits.map((_, i) => i).filter((i) => !owned.includes(i));
  return Array.from(
    { length: Math.min(3, pool.length) },
    () => pool.splice(Math.floor(random() * pool.length), 1)[0],
  );
}
export type Hangar = {
  mods?: number[][];
  records?: { id: number; model: number; points: number }[];
  day?: number;
};
export function tune(h: Hangar, model: number, k: number, cash: number) {
  if (
    !Number.isInteger(model) ||
    model < 0 ||
    model > 9 ||
    !Number.isInteger(k) ||
    k < 0 ||
    k > 3
  )
    return cash;
  const levels = ((h.mods ??= [])[model] ??= [0, 0, 0, 0]);
  const cost = 250 * (1 + levels[k]);
  if (levels[k] >= 3 || cash < cost) return cash;
  levels[k]++;
  return cash - cost;
}
export function record(
  h: Hangar,
  id: number,
  model: number,
  points: number,
  now = Date.now(),
) {
  h.records = [...(h.records ?? []), { id, model, points }]
    .sort((a, b) => b.points - a.points)
    .slice(0, 5);
  const day = Math.floor(now / 86400000);
  if ((h.day ?? -1) >= day) return 0;
  h.day = day;
  return 180;
}
export class FlightKit {
  sensitivity = 1;
  levels = [0, 0, 0, 0];
  picks: number[] = [];
  roll = 0;
  direction = 1;
  hits = 0;
  drones = 0;
  cloak = 0;
  temp = new V();
  has(i: number) {
    return this.picks.includes(i);
  }
  get rate() {
    return (1 + this.levels[1] * 0.09) * (this.has(0) ? 1.4 : 1);
  }
  get thrust() {
    return 1 + this.levels[0] * 0.08;
  }
  get armor() {
    return 1 - this.levels[2] * 0.09;
  }
  get special() {
    return 1 + this.levels[3] * 0.15;
  }
  boost(g: Game, side: number) {
    this.direction = side < 0 ? -1 : 1;
    this.roll = 0.64;
    if (g.model === 2) {
      this.cloak = 1.9;
      g.impactFX.counterUntil = g.elapsed + 2.5;
    }
    if (g.vibration) navigator.vibrate?.(15);
  }
  tick(g: Game, dt: number) {
    this.roll = Math.max(0, this.roll - dt);
    this.cloak = Math.max(0, this.cloak - dt);
    this.drones = Math.max(0, this.drones - dt);
    if (this.has(6) && g.hp > 0) g.hp = Math.min(100, g.hp + 2 * dt);
  }
  impact(g: Game, p: V, crit: boolean) {
    this.hits++;
    if (this.has(3) && this.hits % 6 === 0) g.reactions.cold = 1.65;
    if (this.has(7)) {
      g.reactions.wave = 6;
      g.reactions.age = 0;
      g.reactions.field = 0.88;
      g.reactions.point.copy(p);
    }
    const chain = crit && this.has(1);
    if (chain || this.has(4)) {
      g.flashes.push({
        p: p.clone(),
        m: chain ? "hot" : "orange",
        life: 0.22,
        big: chain,
      });
      if (chain) note(180, 32, 0.38, 0.12);
    }
    return (chain ? 3 : 0) + (this.has(4) ? 0.32 : 0);
  }
  wingmen(g: Game) {
    return this.has(5) || g.model === 5;
  }
  draw(g: Game, v: View, t: number) {
    if (!this.wingmen(g)) return;
    const p = this.temp;
    for (const s of [-1, 1]) {
      const x = s * 2.7,
        y = 0.56 + Math.sin(t * 3 + s) * 0.18;
      p.set(x, y, -0.48).applyQuaternion(g.rot).add(g.pos);
      v.stones.addOne(p, "steel", 0.45, t);
      for (const a of [-1, 1]) {
        p.set(x + 0.33 * a, y, -0.52)
          .applyQuaternion(g.rot)
          .add(g.pos);
        v.stones.addOne(p, "gold", 0.27, 0);
      }
      p.set(x, y, -0.24).applyQuaternion(g.rot).add(g.pos);
      v.cubes.addOne(p, "aqua", 0.24, t);
      v.lights.addOne(p, "aqua", 1.6);
    }
  }
}
