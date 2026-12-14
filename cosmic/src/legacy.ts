import type { Colony } from "./colony";
export const rarities = [
  "Common",
  "Uncommon",
  "Rare",
  "Epic",
  "Legendary",
  "Mythic",
  "Cosmic",
];
export const dyes = [
  "#e0edff",
  "#74ffae",
  "#69cbff",
  "#db9aff",
  "#ffb549",
  "#ff7884",
  "#fff69e",
];
export const slots = ["Drill", "Reactor", "Tractor", "Barrier"];
export const effects = [
  "excavation",
  "fire rate",
  "pickup range",
  "damage resistance",
];
export const factions = [
  "Solar Union",
  "Iron Guild",
  "Prism Collective",
  "Crimson Pirates",
  "Ancient Ones",
];
export const classes = [
  "Scout",
  "Explorer",
  "Miner",
  "Destroyer",
  "Cruiser",
  "Dreadnought",
  "Galactic Titan",
];
export const thresholds = [1, 10, 20, 35, 50, 70, 90];
export type Relic = {
  id: number;
  slot: number;
  rank: number;
  value: number;
  style: number;
};
export const relicName = (r: Relic) =>
  ["Helios", "Aurora", "Eclipse", "Solar", "Nebula", "Zenith"][r.style] +
  " " +
  slots[r.slot];
export function newLegacy() {
  return {
    xp: 0,
    sequence: 0,
    relics: [] as Relic[],
    favorites: [] as number[],
    loadout: [0, 0, 0, 0],
    shards: 0,
    tech: [] as number[],
    cores: 0,
    crew: 0,
    ark: 0,
    rep: [0, 0, 0, 0, 0],
    districts: [0, 0, 0, 0],
    profile: 0,
    assist: true,
    cockpit: false,
    finished: [] as number[],
    near: 0,
  };
}
export const level = (c: Colony) =>
  Math.min(100, 1 + Math.floor(Math.sqrt(c.legacy.xp / 3)));
export const stage = (c: Colony) =>
  thresholds.filter((n) => level(c) >= n).length - 1;
export function equipped(c: Colony, i: number) {
  return c.legacy.relics.find((r) => r.id === c.legacy.loadout[i]);
}
export function stat(c: Colony, i: number) {
  return (
    (equipped(c, i)?.value ?? 0) / 100 +
    (c.legacy.rep[[4, 3, 2, 0][i]] >= 5 ? 0.08 : 0)
  );
}
export function salvage(c: Colony, id: number) {
  const l = c.legacy,
    r = l.relics.find((x) => x.id === id);
  if (!r || l.favorites.includes(id) || l.loadout.includes(id)) return false;
  l.shards += 1 + r.rank;
  l.relics = l.relics.filter((x) => x !== r);
  return true;
}
export function award(
  c: Colony,
  system: number,
  kind: number,
  random = Math.random,
) {
  const l = c.legacy,
    boss = kind === 10,
    event = kind === 9;
  const id = ++l.sequence;
  l.xp += boss ? 280 : event ? 100 : 26 + Math.floor(system / 9) * 12;
  if (kind === 7 || kind === 4 || boss || event) {
    if (!l.tech.includes(system)) l.tech.push(system);
  }
  if (boss || kind === 7 || id % 12 === 0) l.cores++;
  if (event || boss) l.crew++;
  const faction = boss
    ? 0
    : event
      ? 3
      : kind === 7
        ? 4
        : [1, 5, 8].includes(kind)
          ? 2
          : 1;
  l.rep[faction]++;
  const roll = random();
  const rank = Math.max(
    boss ? 4 : event || id % 8 === 0 ? 3 : id === 1 ? 2 : 0,
    roll < 0.004
      ? 6
      : roll < 0.018
        ? 5
        : roll < 0.06
          ? 4
          : roll < 0.16
            ? 3
            : roll < 0.38
              ? 2
              : roll < 0.69
                ? 1
                : 0,
  );
  const slot = id === 1 ? 0 : Math.floor(random() * 4);
  const r = {
    id,
    rank,
    slot,
    style: Math.floor(random() * 6),
    value: 5 + rank * 6 + Math.floor(random() * 5),
  };
  if (l.relics.length >= 24) {
    const lowest = l.relics
      .filter((x) => !l.loadout.includes(x.id) && !l.favorites.includes(x.id))
      .sort((a, b) => a.value - b.value)[0];
    if (!lowest || lowest.value >= r.value) {
      l.shards += rank + 1;
      return r;
    }
    salvage(c, lowest.id);
  }
  l.relics.unshift(r);
  if (!l.loadout[slot]) l.loadout[slot] = id;
  return r;
}
export const phases = ["Keel", "Habitat", "Star drive", "Bridge", "Ascension"];
export function requirements(c: Colony): [string, number, number][] {
  const l = c.legacy;
  return [
    ["Haven level", c.level, [2, 4, 6, 8, 10][l.ark] ?? 10],
    ["Ancient tech", l.tech.length, [1, 3, 6, 9, 12][l.ark] ?? 12],
    ["Legendary cores", l.cores, [0, 1, 3, 5, 8][l.ark] ?? 8],
    ["Engineers", l.crew, [0, 1, 2, 3, 5][l.ark] ?? 5],
    ["Guardians", c.trophies.length, [0, 0, 1, 2, 4][l.ark] ?? 4],
    ["Iron", c.bank[0], (l.ark + 1) * 35],
  ];
}
export function assemble(c: Colony) {
  if (c.legacy.ark >= 5 || requirements(c).some(([, n, max]) => n < max))
    return false;
  c.bank[0] -= 35 * (1 + c.legacy.ark);
  c.legacy.ark++;
  return true;
}
export function district(c: Colony, i: number) {
  const l = c.legacy,
    price = 10 + 15 * l.districts[i];
  if (i < 0 || i > 3 || c.level < 2 || l.districts[i] >= 3 || c.bank[1] < price)
    return false;
  c.bank[1] -= price;
  l.districts[i]++;
  return true;
}
export function forge(c: Colony, id: number) {
  const l = c.legacy,
    r = l.relics.find((x) => x.id === id);
  if (!r || l.shards < 6 + r.rank || r.value >= 49) return false;
  l.shards -= 6 + r.rank;
  r.value = Math.min(49, r.value + 3);
  return true;
}
