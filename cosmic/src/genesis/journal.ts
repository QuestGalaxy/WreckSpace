import { returnArc } from "./wilds";
import { Vector3 as V } from "three";
import { Body, rng } from "../vox";
import type { Flight } from "./sim";
import type { View } from "../render";
import { centerOf, province, crustColors } from "./continents";

export const journalState = () => ({
  lastPage: -1,
  pages: [] as number[],
  trackingPage: -1,
  reading: 0,
  species: [] as number[],
  storm: -1,
  weatherCount: 0,
  perks: 0,
});
export const kinds = [
  "Sanctuary",
  "Grotto",
  "Derelict",
  "Titan",
  "Geode",
  "Observatory",
  "Outpost",
  "Cascade",
  "Monolith",
];
const sizes = [15, 15, 10, 10, 15, 10, 10, 10, 5];
const epithets = [
  "Echo",
  "Saffron",
  "Glass",
  "Singing",
  "Lost",
  "First",
  "Sunken",
  "Wild",
  "Silent",
  "Last",
  "Dusk",
  "Ancient",
  "Midnight",
  "Dawn",
  "Hidden",
];
export const records = Array.from({ length: 100 }, (_, id) => {
  const a = (((id % 12) + 0.52) * Math.PI) / 6 - Math.PI;
  const r = 2150 + Math.floor(id / 12) * 1160 + Math.sin(id * 7) * 110;
  const p = centerOf(true)
    .clone()
    .add(
      new V(
        r * Math.cos(a),
        Math.sqrt(16000 ** 2 - r * r) + 490,
        r * Math.sin(a),
      ),
    );
  const zone = province(p.x - 1450, p.z + 3060);
  let n = (id * 37) % 100,
    k = 0;
  while (n >= sizes[k]) n -= sizes[k++];
  return {
    id,
    zone,
    k,
    p,
    name: epithets[n] + " " + kinds[k],
    stop: p.clone().add(new V(0, 6, 62)),
  };
});
export const badges = [
  "Pulse radar",
  "Cargo pods",
  "Thermal lining",
  "Rapid extractor",
  "Warp coils",
  "Aurora drive",
];
export const thresholds = [1, 5, 12, 25, 50, 100];
export const weatherNames = [
  "Meteor shower",
  "Eruption",
  "Whale migration",
  "Corsair raid",
  "Distress beacon",
  "Rockfall",
  "Crystal squall",
  "Island drift",
  "Hive skirmish",
  "Spatial rift",
  "Eclipse",
  "Golden rain",
];
export function landmark(id: number) {
  const { k, p, zone } = records[id],
    b = new Body(p.clone(), 1.45),
    random = rng(81000 + id),
    accent = crustColors[zone];
  for (let x = -16; x <= 16; x++)
    for (let z = -14; z <= 14; z++) {
      const d = Math.hypot(x, z) + random() * 2;
      if (d > 15) continue;
      const h = Math.ceil((16 - d) * (0.51 + random() * 0.45));
      b.box(x, -7 - h, z, 1, h, 1, "deep");
      b.put(x, -7, z, accent);
      if (k === 1 || k === 4 || k === 7) {
        const height = Math.floor(
          Math.max(0, Math.sin(x * 0.4 + id) + Math.cos(z * 0.32)) * 6,
        );
        if (k === 1 && Math.hypot(x, z) > 7 && (z < 0 || Math.abs(x) > 5))
          b.box(x, -6, z, 1, 9 + height, 1, "rock");
        if (k === 4 && random() < 0.063)
          b.box(x, -6, z, 1, 6 + height, 1, x > 0 ? "pink" : "aqua");
        if (k === 7 && z < -4)
          b.box(x, -6, z, 1, 14 + height, 1, Math.abs(x) < 4 ? "ice" : "rock");
      }
    }
  if (k === 0 || k === 6) {
    for (const side of [-1, 1]) {
      b.box(side * 8 - 2, -6, -3, 5, 13, 6, k ? "steel" : "cream");
      b.box(side * 8 - 3, 7, -4, 7, 2, 8, k ? "red" : "gold");
      b.box(side * 8 - 2, 2, 3, 5, 1, 1, "ice");
    }
    if (!k) b.box(-9, 9, -3, 19, 3, 6, "amber");
  } else if (k === 2) {
    b.box(-3, -6, -11, 7, 6, 22, "steel");
    b.box(-13, -4, -2, 27, 2, 6, "white");
    b.box(-2, 0, -2, 5, 3, 7, "blue");
    b.box(-12, -2, 2, 9, 1, 1, "red");
  } else if (k === 3) {
    b.box(-5, -6, -4, 11, 13, 8, "rock");
    b.box(-4, 7, -3, 9, 6, 7, "slate");
    for (const d of [-1, 1]) {
      b.box(d * 7 - 1, -5, -2, 3, 10, 4, "rock");
      b.put(2 * d, 10, 4, "hot");
    }
  } else if (k === 5) {
    for (let j = 0; j < 96; j++) {
      const a = (j * Math.PI) / 48;
      b.box(
        Math.round(9 * Math.sin(a)) - 1,
        3 + Math.round(9 * Math.cos(a)),
        0,
        3,
        2,
        2,
        j % 6 ? "white" : "jet",
      );
    }
  } else if (k === 8) {
    b.box(-2, -6, -2, 5, 25, 5, "night");
    b.box(-1, 2, 3, 3, 14, 1, "nova");
  }
  // Local flora, mineral fans and a broken rim distinguish each island.
  for (let j = 0; j < 14; j++) {
    const a = j * 2.4 + id,
      r = 10 + random() * 2,
      x = Math.round(r * Math.cos(a)),
      z = Math.round(r * Math.sin(a));
    if (z > 4 && Math.abs(x) < 5) continue;
    const h = 2 + Math.floor(random() * 6);
    if (zone === 8 || zone === 0 || zone === 5) {
      b.box(x, -6, z, 1, h, 1, zone === 8 ? "cream" : "wood");
      b.box(x - 2, h - 6, z - 2, 5, 1, 5, zone === 8 ? "nova" : accent);
      b.box(x - 1, h - 5, z - 1, 3, 1, 3, zone === 8 ? "haze" : "lime");
    } else b.box(x, -6, z, 1, h, 1, j % 2 ? accent : "rock");
  }
  b.box(-1, -6, 4, 3, 7, 3, "gold");
  b.box(-1, 1, 4, 3, 3, 3, "aqua");
  return b;
}
export function nextPages(f: Flight) {
  const e = f.s.expedition;
  return records
    .filter((r) => !e.pages.includes(r.id))
    .sort((a, b) => a.p.distanceToSquared(f.p) - b.p.distanceToSquared(f.p))
    .slice(0, 3);
}
export function setCourse(f: Flight, id: number) {
  const e = f.s.expedition,
    r = records[id];
  if (!r || !e.reborn || !f.s.crown.tour || f.s.fault || e.pages.includes(id))
    return;
  e.trackingPage = id;
  e.reading = 0;
  e.orbiting = e.tracking = e.parked = false;
  e.signal = e.lastDiscovery = e.task = -1;
  e.path = [];
  if (r.stop.distanceTo(f.p) > 150) {
    if (f.p.y < -1100) returnArc(f);
    else e.path.push([f.p.x, 640, f.p.z]);
    e.path.push([r.stop.x, 640, r.stop.z]);
  }
  f.s.auto = true;
  f.s.galaxy.cruise = false;
  f.speed = 0;
  f.dirty = true;
  f.navigate();
}
export function aimPage(f: Flight) {
  const e = f.s.expedition,
    r = records[e.trackingPage];
  if (!r) return false;
  f.focus.copy(r.p);
  f.approach.copy(r.stop);
  if (
    e.path.length &&
    f.routePoint.fromArray(e.path[0]).distanceToSquared(f.p) < 16
  )
    e.path.shift();
  if (e.path.length) f.routePoint.fromArray(e.path[0]);
  else f.routePoint.copy(r.stop);
  f.arrived = !e.path.length && f.p.distanceToSquared(r.stop) < 9;
  return true;
}
export function journalTick(f: Flight, dt: number) {
  const e = f.s.expedition;
  if (!e.reborn) return;
  if (!f.s.crown.tour) {
    e.trackingPage = -1;
    return;
  }
  for (const r of records) {
    const d = f.p.distanceToSquared(r.p),
      id = "exp/page" + r.id;
    if (d > 900 ** 2) {
      if (!f.changes.has(id)) f.bodies.delete(id);
      continue;
    }
    if (!f.bodies.has(id)) f.bodies.set(id, landmark(r.id));
    if (
      d < 120 ** 2 &&
      !f.s.auto &&
      e.trackingPage < 0 &&
      e.signal < 0 &&
      !e.pages.includes(r.id)
    ) {
      e.trackingPage = r.id;
      e.path = [];
      e.reading = 0;
    }
  }
  const r = records[e.trackingPage];
  if (!r) return;
  if (r.p.distanceToSquared(f.p) > 79 ** 2 || Math.abs(f.speed) > 12) {
    e.reading = 0;
    return;
  }
  e.reading += dt;
  if (e.reading < 2) return;
  e.trackingPage = -1;
  e.path = [];
  e.reading = 0;
  f.s.auto = false;
  if (e.pages.includes(r.id)) return;
  e.lastPage = r.id;
  e.pages.push(r.id);
  f.s.galaxy.credits += 20 + r.k * 5;
  const rank = thresholds.filter((n) => e.pages.length >= n).length;
  const unlock =
    rank > e.perks ? badges[rank - 1] : "+" + (20 + r.k * 5) + " CR";
  e.perks = rank;
  f.dirty = true;
  f.ping(4);
  f.pilot.celebrate = 1;
  f.notice(r.name + " · " + unlock);
}
export function trail(f: Flight, v: View, t: number) {
  const e = f.s.expedition,
    r = records[e.trackingPage];
  if (!e.reborn || !f.s.crown.tour) return;
  if (r && f.p.distanceToSquared(r.p) < 500 ** 2) {
    for (let j = 0; j < 36; j++) {
      const a = (j * Math.PI) / 18 + t;
      v.cubes.addOne(
        r.p.clone().add(new V(Math.cos(a) * 21, Math.sin(a) * 21, 10)),
        j < 18 * e.reading ? "gold" : "aqua",
        0.85,
        a,
      );
    }
  }
}
