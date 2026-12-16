import { createNoise3D } from "simplex-noise";

// A deterministic 64³ signed density field, independent of renderer and save order.
export const indexAt = (x: number, y: number, z: number) =>
  x + 32 + 64 * (y + 32) + 4096 * (z + 32);
export function strata() {
  let seed = 39173;
  const noise = createNoise3D(
    () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296,
  );
  const field = new Int8Array(64 ** 3);
  for (let z = -26; z <= 26; z++)
    for (let y = -31; y <= 31; y++)
      for (let x = -31; x <= 31; x++) {
        const bend = noise(x * 0.054, y * 0.061, z * 0.05) * 3.7;
        const u = (x + bend) * 0.094,
          v = (y - bend * 0.57) * 0.085,
          w = (z + bend * 0.73) * 0.101;
        const ridge =
          noise(u, v, w) +
          0.48 * noise(u * 2.12, v * 2.2, w * 2.1) +
          0.23 * noise(u * 4, v * 4, w * 4);
        const lobes = Math.hypot(
          (Math.abs(x) - 10) * 1.18,
          y + 0.21 * x,
          z * 1.2,
        );
        const radius = 20.7 + ridge * 3.4 + 2.6 * Math.sin(0.31 * x + 0.21 * z);
        field[indexAt(x, y, z)] = Math.max(
          -127,
          Math.min(127, Math.round(9 * (radius - lobes))),
        );
      }
  return field;
}
let cached: Int8Array | undefined;
export function terrain() {
  return (cached ??= strata());
}
export function seedTerrain(data: Int8Array) {
  cached = data;
}
