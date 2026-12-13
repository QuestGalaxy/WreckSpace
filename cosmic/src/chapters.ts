import { Body, type M, rng } from "./vox";
import { Vector3 as V } from "three";

export const chapters = [
  [
    0,
    "Last Call",
    "Cloud Ray",
    "If you hear me, follow the lights. Leave the last one dark.",
    "Break the pod free|Pull in the pod|Catch the ray",
    "fire,mag,boost",
    "The pod is empty. Mira’s recording came from Honeycore.",
    "aqua",
    "steel",
  ],
  [
    1,
    "Split Mountain",
    "Honey Titan",
    "There’s a heartbeat inside that rock. The miners are still in there!",
    "Mine the gold vein|Open the tunnel|Pull the gold node",
    "fire,fire,mag",
    "The survivors say Mira left a trail to Prism Reef.",
    "amber",
    "rock",
  ],
  [
    2,
    "False Lights",
    "Prism Serpent",
    "Only the true reflection lights the next mirror.",
    "Wake the blue mirror|Pull the broken lens|Light the last mirror",
    "fire,mag,fire",
    "The mirrors reveal an escape route. A fleet is trapped beyond the lava river.",
    "pink",
    "blue",
  ],
  [
    6,
    "Red Evacuation",
    "Ash King",
    "Clear the route before the vents blow. The courier has Mira’s black box.",
    "Open the first vent|Cool the second vent|Reach the fleet",
    "fire,mag,boost",
    "The courier is safe. The last piece of the black box lies under the ice.",
    "orange",
    "ruby",
  ],
  [
    7,
    "Silent Log",
    "Ice Bell",
    "Three layers of ice seal the log. Break through and listen.",
    "Break the ice wall|Recover the log|Decode the signal",
    "fire,mag,fire",
    "Mira put out the beacons herself! Solara’s repair system runs on parts stripped from our homes.",
    "ice",
    "steel",
  ],
  [
    8,
    "Living Bridge",
    "Root Mother",
    "Give each island its own light. Then they can leave the Architect’s grid.",
    "Take the first seed|Fly through the roots|Transfer the light",
    "mag,boost,fire",
    "The forest makes its own light now. A courier in Neon City is doing the same.",
    "lime",
    "leaf",
  ],
  [
    10,
    "Night Race",
    "Ghost Racer",
    "They’re chasing the courier. Shake the racer that copies your moves!",
    "Pass the west gate|Trace the courier|Cross the bridge",
    "boost,mag,boost",
    "The courier hands you a circuit that can separate the beacons. It needs power.",
    "nova",
    "night",
  ],
  [
    11,
    "Eye of the Storm",
    "Ion Hawk",
    "Catch the charge before the storm fades and the circuit closes.",
    "Light the conductor|Catch the charge|Power the grid",
    "fire,mag,fire",
    "The circuit hums. For the first time, Mira is live. “Find three buoys in the void.”",
    "aqua",
    "deep",
  ],
  [
    9,
    "Return Orbit",
    "Orbit Eater",
    "I’ll guide you. Rescue the buoys before gravity pulls you in.",
    "Pull the first buoy|Escape gravity|Get the coordinates",
    "mag,boost,mag",
    "Three signals converge. Mira is waiting at the heart of Solara.",
    "pink",
    "night",
  ],
  [
    12,
    "Tenth Beacon",
    "The Architect",
    "We’ll light the last beacon together. Each world will carry its own light.",
    "Break the central link|Pull Mira to safety|Reach the last beacon",
    "fire,mag,boost",
    "Mira is back at your side. Ten beacons shine independently. Sunset Port opens its gates. Welcome home, pilot.",
    "gold",
    "deep",
  ],
] as const;
export const abilities = [
  "Gravity",
  "Echo",
  "Frost",
  "Magma",
  "Ion",
  "Supernova",
];
export const unlock = [0, 1, 2, 3, 6, 8];
export const routes = [
  "Pod recovered",
  "Mine reopened",
  "Reef restored",
  "Fleet rescued",
  "Log decoded",
  "Garden revived",
  "Courier safe",
  "Grid online",
  "Coordinates found",
  "Galaxy liberated",
];
export const actions = [
  "mag,boost",
  "mag,boost",
  "mag,fire",
  "boost,fire",
  "fire,boost",
  "mag,fire",
  "boost,boost",
  "mag,mag",
  "boost,mag",
  "fire,mag",
];
export type StorySave = {
  cleared: number;
  selected: number;
  steps: number[];
  perks: number[];
  allies: number;
  nodes?: number[];
  patrolCounts?: number[];
  patrolScores?: number[];
  streaks?: number[];
  heavy?: boolean;
  gun?: number;
  long?: number;
  times?: number[];
  builds?: number[][];
  offers?: number[][];
  legs?: number[];
  pair: number[];
};
export const freshStory = (): StorySave => ({
  cleared: 0,
  selected: 0,
  steps: Array(10).fill(0),
  perks: Array(10).fill(-1),
  allies: 0,
  pair: [0, 0],
});
export function complete(s: StorySave, i: number) {
  if (i !== s.cleared || i >= 10 || i < 0) return 0;
  s.cleared++;
  const gift = unlock.indexOf(s.cleared);
  if (gift > 0) s.pair[1] = gift;
  s.selected = Math.min(9, i + 1);
  return 300 + 100 * i;
}

// Three independently animated chunks. Both wings detach as their resonance seals break.
export function guardian(id: number) {
  const parts = [0, 1, 2].map(() => new Body(new V(), 0.48));
  const [, , , , , , , glow, armor] = chapters[id],
    rand = rng(id + 13);
  const shade = (): M =>
    rand() < 0.14 ? "slate" : rand() < 0.24 ? "deep" : armor;
  for (let x = -30; x <= 30; x++)
    for (let y = -17; y <= 17; y++) {
      const u = Math.abs(x),
        d = Math.hypot(x, y),
        a = Math.atan2(y, x),
        wing = Math.sign(x);
      const core = Math.hypot(x / 7, y / 7);
      const shapes = [
        Math.abs(y - 2 - 0.013 * u * u + u * 0.24) < 8 - u * 0.27,
        Math.hypot((u - 16) / 10, (y + 2) / 10) < 1 + rand() * 0.09,
        Math.hypot((u % 8) - 4, y - 5 * Math.sin(x * 0.26)) < 4.7 && u < 28,
        y > -10 + u * 0.26 &&
          y < 11 + 3 * Math.sin(u * 1.4) - u * 0.55 &&
          u < 21,
        y > -9 && y < 14 && u < 6 + (14 - y) ** 2 * 0.023,
        d < 15 + 5 * Math.cos(a * 7) && Math.cos(a * 7) > -0.3,
        u < 25 && Math.abs(y + u * 0.26 - 1) < 8 - u * 0.23,
        u < 28 &&
          Math.abs(y - 6 * Math.sin(u * 0.16 - 1) - u * 0.18) < 7 - u * 0.12 &&
          y > -7 + (u % 5),
        Math.abs(d - 14) < 2.6 + 1.5 * Math.cos(a * 6),
        Math.abs(u + Math.abs(y) - 17) < 3 ||
          (u < 22 && u > 16 && Math.abs(y) < 11),
      ];
      if (core > 1 && !shapes[id]) continue;
      const b = parts[core <= 1 || u < 5 ? 2 : wing < 0 ? 0 : 1];
      const h = Math.max(
        1,
        Math.round(
          core < 1
            ? 4 + 3 * (1 - core)
            : 2 + 1.7 * Math.sin(u * 0.53 + y * 0.42),
        ),
      );
      for (let z = -h; z <= h; z++) {
        const edge = z === h,
          band = (u + Math.floor(y * 0.64) + id) % 8 === 0;
        const m: M =
          edge && band
            ? glow
            : edge && y > 4 && id === 1
              ? "grass"
              : edge && u > 9 && (u + id) % 9 === 0
                ? "gold"
                : shade();
        b.put(x, y, z, m);
      }
    }
  const head = parts[2];
  for (const s of [-1, 1]) {
    head.box(s * 3 - 2, 0, 6, 5, 3, 2, "night");
    head.box(s * 3 - 1, 1, 8, 3, 1, 1, glow);
    head.put(s * 3, 1, 9, "jet");
    for (let k = 0; k < 5; k++)
      head.box(
        s * (k + 1),
        2 + Math.floor(k / 2),
        8,
        1,
        2,
        1,
        id === 9 ? "gold" : armor,
      );
    if ([1, 3, 5, 7, 9].includes(id))
      for (let h = 0; h < 7; h++)
        head.box(
          s * (4 + Math.floor(h * 0.53)),
          5 + h,
          1,
          2,
          1,
          3,
          h > 4 ? glow : "gold",
        );
  }
  head.box(-2, -3, 6, 5, 1, 2, "night");
  head.box(-1, -3, 8, 3, 1, 1, glow);
  return parts;
}

// Transmissions are tied to checkpoints so the current clue survives a reload.
export const radio = [
  [
    "Port • Mira never returned. Can you see her pod?",
    "Pilot • Ten stars scratched on the inside of the glass.",
    "Mira • If you found my log, follow the ray.",
  ],
  [
    "Miner • Listen for three taps. That’s us.",
    "Pilot • The vein splits. Air pocket on the right.",
    "Miner • Grab the node! The Titan is pulling us back in!",
  ],
  [
    "Mira • I hid the civilian routes behind the mirrors.",
    "Pilot • That’s the old port insignia on the lens.",
    "Courier • Light the last mirror to see us.",
  ],
  [
    "Courier • One of the ships lost an engine.",
    "Pilot • Diverting lava to the empty vent.",
    "Courier • I’m the last ship. Take the box.",
  ],
  [
    "Pilot • This box has Mom’s old access code.",
    "Mira • I had to keep this from you. I’m sorry.",
    "Mira • Listen. Something is counting houses.",
  ],
  [
    "Gardener • We planted a seed for every home we lost.",
    "Pilot • The roots carry power to the other islands!",
    "Gardener • Light the first house for us.",
  ],
  [
    "Courier • If you see me in the mirror, don’t follow.",
    "Pilot • Two trails. One has a heartbeat.",
    "Courier • That’s me! The ghost copies your moves.",
  ],
  [
    "Pilot • Circuit connected. The current is reversing.",
    "Courier • Hold the charge. The storm is dying down.",
    "Mira • This is live. Can you hear me?",
  ],
  [
    "Mira • The first buoy has Mom’s call sign.",
    "Pilot • It’s pulling me in. Cutting the link.",
    "Mira • Hold on! We’ll find the last point together.",
  ],
  [
    "Architect • To save ten homes, I must dismantle one.",
    "Mira • You missed something. We’re connected now.",
    "Pilot • Take the left beacon. I’ve got the right.",
  ],
];
