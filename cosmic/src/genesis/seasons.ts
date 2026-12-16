import { Vector3 as V } from "three";
import { Body, type M } from "../vox";
import type { Flight } from "./sim";
import type { View } from "../render";
import { weatherNames } from "./journal";
import { fauna } from "./reborn";

export const seasonState = () => ({
  eventOrigin: [] as number[],
  lastEvent: -1,
  events: [] as number[],
});
const hues: M[] = [
  "orange",
  "amber",
  "blue",
  "red",
  "ice",
  "slate",
  "aqua",
  "leaf",
  "gold",
  "nova",
  "night",
  "hot",
];
function visitor(n: number) {
  const b = new Body(new V(), 0.64);
  if (n === 2) return fauna(3);
  if (n === 8) return fauna(4);
  if (n === 3 || n === 4) {
    b.box(-1, -1, -6, 3, 3, 11, "steel");
    b.box(-7, 0, -1, 15, 1, 4, hues[n]);
    b.box(-1, 1, -2, 3, 2, 4, "blue");
    for (const d of [-1, 1]) b.box(d * 4, 0, 2, 2, 2, 2, "jet");
  } else if (n === 7) {
    b.s = 1.8;
    for (let x = -7; x <= 7; x++)
      for (let z = -7; z <= 7; z++) {
        const h = 8 - Math.ceil(Math.hypot(x, z));
        if (h > 0) {
          b.box(x, -h, z, 1, h, 1, "deep");
          b.put(x, 0, z, "grass");
        }
      }
    b.box(0, 1, 0, 2, 6, 2, "wood");
    b.box(-3, 6, -3, 8, 3, 8, "leaf");
  } else if (n === 9 || n === 10) {
    for (let i = 0; i < 96; i++)
      b.box(
        Math.round(11 * Math.sin(i * 0.066)),
        Math.round(11 * Math.cos(i * 0.066)),
        0,
        2,
        2,
        2,
        hues[n],
      );
  } else {
    for (let x = -3; x <= 3; x++)
      for (let y = -3; y <= 3; y++)
        for (let z = -3; z <= 3; z++)
          if (x * x + y * y + z * z <= 10)
            b.put(x, y, z, (x + y + z) % 3 ? hues[n] : "cream");
  }
  return b;
}
export function seasons(f: Flight) {
  const e = f.s.expedition,
    t = f.s.clock;
  if (!e.reborn) return;
  const epoch = Math.floor(t / 54),
    phase = t % 54;
  if (phase < 17 || !f.s.crown.tour || epoch !== e.lastEvent) {
    if (e.storm >= 0)
      for (let j = 0; j < 6; j++) {
        const id = "exp/event/" + e.lastEvent + "/" + j;
        if (!f.changes.has(id)) f.bodies.delete(id);
      }
    e.storm = -1;
  }
  if (!f.s.crown.tour || phase < 17 || e.orbiting) return;
  if (e.lastEvent !== epoch) {
    if ((f.s.auto && !f.arrived) || Math.abs(f.speed) > 35 || f.inbound) return;
    e.lastEvent = epoch;
    e.storm = (epoch * 7 + 2) % 12;
    e.eventOrigin = new V(0, 18, -80).applyQuaternion(f.q).add(f.p).toArray();
    f.notice("PIP · " + weatherNames[e.storm] + " nearby");
    f.dirty = true;
  }
  const n = e.storm;
  if (n < 0) return;
  const anchor = new V().fromArray(e.eventOrigin);
  if (anchor.distanceToSquared(f.p) > 640 ** 2) return;
  const count = n === 7 || n === 9 || n === 10 || n === 4 ? 1 : n === 2 ? 3 : 6;
  for (let j = 0; j < count; j++) {
    const id = "exp/event/" + epoch + "/" + j;
    if (f.changes.has(id)) continue;
    let b = f.bodies.get(id);
    if (!b) {
      b = visitor(n);
      f.bodies.set(id, b);
    }
    const a = (phase - 17) * 0.21 + j * 2.4;
    b.p.copy(anchor);
    if (n === 2 || n === 7) {
      b.p.x += (phase - 32) * (n === 2 ? 4 : 1.5);
      b.p.z -= j * 24;
      b.p.y += j * 6 + Math.sin(a) * 3;
      b.q.setFromAxisAngle(new V(0, 1, 0), -1.57);
    } else if (n === 3 || n === 8) {
      b.p.x += Math.cos(a) * 34;
      b.p.z += Math.sin(a) * 21;
      b.p.y += Math.sin(a * 2) * 6;
      b.q.setFromAxisAngle(new V(0, 1, 0), -a);
    } else if (count > 1) {
      const u = ((phase - 17) * 0.121 + j * 0.618) % 1;
      b.p.x += Math.sin(j * 5) * 41 + u * 11;
      b.p.y += n === 1 ? Math.sin(Math.PI * u) * 42 - 19 : 37 - 58 * u;
      b.p.z += Math.cos(j) * 20;
    } else b.p.y += Math.sin(a) * 3;
  }
  // Come close to a passing event or open its destructible source to collect a sample.
  if (
    !e.events.includes(epoch) &&
    (anchor.distanceToSquared(f.p) < 42 ** 2 ||
      f.changes.has("exp/event/" + epoch + "/0"))
  ) {
    e.events.push(epoch);
    e.weatherCount++;
    f.s.galaxy.credits += 18;
    f.s.boost = 100;
    f.ping(2);
    f.dirty = true;
    f.notice(weatherNames[n] + " · +18 CR · Boost restored");
  }
}
export function weatherFx(f: Flight, v: View, t: number) {
  const e = f.s.expedition,
    n = e.storm;
  if (n < 0 || !f.s.crown.tour) return;
  const p = new V().fromArray(e.eventOrigin);
  if (p.distanceToSquared(f.p) > 380 ** 2) return;
  const point = new V();
  for (let j = 0; j < 80; j++) {
    const a = j * 2.4 + t,
      u = (t * 0.47 + j * 0.618) % 1;
    if (n === 9 || n === 10)
      point.set(11 * Math.cos(a), 11 * Math.sin(a), u * 12);
    else if (n === 2 || n === 3 || n === 4 || n === 8)
      point.set(
        20 * Math.sin(a * 0.4),
        Math.cos(a) * 4,
        17 * Math.cos(a * 0.4),
      );
    else
      point.set(
        42 * Math.sin(j * 1.3),
        n === 1 ? Math.sin(u * Math.PI) * 33 : 35 - u * 64,
        29 * Math.cos(j * 0.73),
      );
    v.cubes.addOne(point.add(p), j % 4 ? hues[n] : "jet", 0.17 + 0.29 * u, a);
  }
}
