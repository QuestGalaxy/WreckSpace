import { newLegacy } from "./legacy";
import type { Ore } from "./economy";
export const minerals = [
  "Iron",
  "Gold",
  "Crystal",
  "Amethyst",
  "Magma",
  "Nova",
  "Quantum",
];
export const plans: [string, string, number[]][] = [
  ["Refinery", "Smelt every 4 cubes into bonus iron", [8]],
  ["Vector engines", "Boost travels 25% farther", [26, 5]],
  ["Radar tower", "Track distant signals and rare veins", [42, 8]],
  ["Drone factory", "Pip retrieves distant cubes automatically", [55, 10, 6]],
  ["Warehouse", "Expand cargo to 120 cubes", [48, 12, 8]],
  ["Research lab", "Unlock modular ship crafting", [62, 18, 12, 5]],
  ["Command spire", "Open dangerous inner systems", [85, 20, 18, 9]],
  ["Warp gate", "Cross into the second galaxy", [120, 25, 24, 16, 2, 1]],
  [
    "Shipyard",
    "Dispatch a freighter on real-time voyages",
    [150, 40, 32, 22, 3, 2],
  ],
  [
    "Biosphere",
    "Expand the island and double refinery yield",
    [210, 55, 40, 32, 5, 3, 1],
  ],
];
export const gear = [
  ["Wing fins", "Agility"],
  ["Thrusters", "Speed"],
  ["Cockpit", "Pickup range"],
  ["Plating", "Impact resistance"],
  ["Shield", "Regeneration"],
  ["Cannons", "Excavation"],
  ["Cargo pods", "Capacity"],
  ["Drone racks", "Escort slots"],
];
export const drones = [
  "Pip · Collector",
  "Pick · Miner",
  "Aegis · Guard",
  "Patch · Repair",
  "Echo · Scout",
  "Haul · Cargo",
];
export const galaxies = [
  "Aurora",
  "Ember Reach",
  "Glass Ocean",
  "Event Horizon",
  "Starfall",
];
export const sectors = [
  "Cloudfall",
  "Honeycore",
  "Prism Reef",
  "Lava Core",
  "Frost Nova",
  "Dark Void",
  "Sunset Port",
  "Lost Temple",
  "Crown",
];
export const bosses = [
  "Sun Eater",
  "Forge Serpent",
  "Mirror Queen",
  "Void Monarch",
  "Astral Leviathan",
];
export const ranks = ["MK I", "MK II", "MK III", "Elite", "Legendary"];
export function colony() {
  return {
    legacy: newLegacy(),
    cargo: [] as Ore[],
    wings: [] as number[],
    level: 0,
    bank: minerals.map(() => 0),
    modules: gear.map(() => 0),
    fleet: [] as number[],
    active: [] as number[],
    surveyed: [] as number[],
    visited: [] as number[],
    trophies: [] as number[],
    finds: [] as number[],
    runs: 0,
    rescues: 0,
    paint: 0,
    trail: 0,
    mission: 0,
    job: 0,
    lost: [] as Ore[],
    lostAt: 0,
    events: 0,
    blueprint: 0,
  };
}
export type Colony = ReturnType<typeof colony>;
export function materials(items: Ore[], level: number) {
  const n = items.length;
  return [
    n + (level ? Math.floor(n / 4) * (level >= 10 ? 2 : 1) : 0),
    Math.floor(n / 5) + items.filter((x) => x === "amber").length,
    items.filter((x) => x === "aqua").length,
    items.filter((x) => x === "pink").length,
    0,
    items.filter((x) => x === "nova").length,
    0,
  ];
}
export function credit(c: Colony, amount: number[]) {
  amount.forEach((x, i) => (c.bank[i] += x));
}
export function recipe(
  c: Colony,
  kind: string,
  i: number,
): number[] | undefined {
  if (kind === "build" && i === c.level) return plans[i]?.[2];
  if (
    kind === "drone" &&
    c.level >= 4 &&
    i > 0 &&
    i < drones.length &&
    !c.fleet.includes(i)
  )
    return [25 * i, 6 * i, 5 * i, i * 2];
  if (kind === "gear" && c.level >= 6 && gear[i] && c.modules[i] < 4) {
    const n = c.modules[i] + 1;
    return [
      n * 18,
      n * 6,
      n * 4,
      n * 2,
      n - 1,
      Math.max(0, n - 2),
      n === 4 ? 1 : 0,
    ];
  }
}
export function craft(c: Colony, kind: string, i: number) {
  const cost = recipe(c, kind, i);
  if (!cost || cost.some((x, j) => c.bank[j] < x)) return false;
  cost.forEach((x, j) => (c.bank[j] -= x));
  if (kind === "build") {
    c.level++;
    if (c.level === 4) {
      c.fleet.push(0);
      c.active.push(0);
    }
  } else if (kind === "gear") c.modules[i]++;
  else c.fleet.push(i);
  return true;
}
export function access(c: Colony, id: number) {
  const a = Math.floor(id / 9),
    s = id % 9;
  if (id < 0 || id >= 45) return "Unknown system";
  if (a === 4 && c.legacy.ark < 5) return "Complete Cosmic Ark";
  if (a && c.level < 8) return "Build warp gate";
  if (a > 1 && !c.trophies.includes(a - 1)) return "Defeat " + bosses[a - 1];
  if (
    s === 8 &&
    c.surveyed.filter((n) => Math.floor(n / 9) === a && n % 9 !== 8).length < 5
  )
    return "Survey 5 systems";
  if (s === 7 && c.level < 7) return "Build command spire";
  return "";
}
export const tier = (c: Colony) =>
  Math.floor(c.modules.reduce((a, b) => a + b, 0) / gear.length);

const worlds = [
  sectors,
  [
    "Cinder Veil",
    "Copper Hive",
    "Flare Garden",
    "Caldera",
    "Ashwinter",
    "Black Furnace",
    "Kiln Harbor",
    "Solar Ruins",
    "Forge Serpent",
  ],
  [
    "Blue Lagoon",
    "Coral Crown",
    "Opal Shallows",
    "Steam Vents",
    "Ice Cathedral",
    "Midnight Trench",
    "Tide Terminal",
    "Sunken Archive",
    "Mirror Queen",
  ],
  [
    "Twilight",
    "Ghost Swarm",
    "Neon Wastes",
    "Red Dwarf",
    "Pale Echo",
    "Singularity",
    "Last Anchorage",
    "Silent City",
    "Void Monarch",
  ],
  [
    "Rose Nebula",
    "Sunforge",
    "Starlit Reef",
    "Cinder Ring",
    "Ivory Spire",
    "Night Garden",
    "Ark Harbor",
    "First Light",
    "Astral Leviathan",
  ],
];
export const worldName = (id: number) =>
  id === 8 ? bosses[0] : worlds[Math.floor(id / 9)][id % 9];
export const markets = [
  [1, 15, 2, 6],
  [2, 9, 3, 6],
  [3, 12, 4, 1],
  [4, 3, 6, 1],
  [2, 15, 6, 1],
];
export function barter(c: Colony, id: number) {
  const [from, price, to, n] = markets[id];
  if (c.bank[from] < price) return false;
  c.bank[from] -= price;
  c.bank[to] += n;
  return true;
}
