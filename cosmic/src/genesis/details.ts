import { Vector3 as V } from "three";
import { Body, rng, tree, key } from "../vox";
import { crystal, house } from "../world";

// Small independent lattices give the player fine-scale, persistent cuts.
export function habitats(bodies: Map<string, Body>) {
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const random = rng(744 + side * 105 + i * 23);
      const reef = i < 3;
      const b = new Body(
        new V(
          side * (reef ? 13 + random() * 3 : 27 + random() * 3),
          reef ? -5 + side * (i - 1) * 5 : -17 + side * 3,
          reef ? -1322 - i * 22 : -2924 - (i - 3) * 16,
        ),
        reef ? 0.32 : 0.69,
      );
      for (let x = -16; x <= 16; x++)
        for (let z = -11; z <= 11; z++) {
          const d =
            Math.hypot(x * 0.71, z) +
            Math.sin(x * 0.42 + side) * 1.3 +
            Math.cos(z * 0.82) * 0.9;
          if (d > 10.5) continue;
          const top = Math.round(
            1.9 * Math.sin(x * 0.28 + z * 0.16) - Math.max(0, d - 6) * 0.77,
          );
          const bottom = Math.floor(-17 + d * 1.13 - random() * 3);
          for (let y = bottom; y <= top; y++) {
            const pocket = Math.hypot(x + side * 4, y + 6, z - 6);
            if (pocket < 5.3) continue;
            b.put(
              x,
              y,
              z,
              y === top
                ? reef
                  ? "mint"
                  : "grass"
                : pocket < 6.7
                  ? reef
                    ? "aqua"
                    : "amber"
                  : y < bottom + 2
                    ? "deep"
                    : random() < 0.28
                      ? "light"
                      : "rock",
            );
          }
          if (!b.cells.has(key(x, top, z))) continue;
          if (random() < 0.046) {
            const h = 2 + Math.floor(random() * 5);
            b.box(x, top + 1, z, 1, h, 1, reef ? "rose" : "mint");
            for (const j of [-1, 1]) {
              b.box(x + j, top + h - 1, z, 1, 2, 1, reef ? "rose" : "leaf");
              b.put(x + j, top + h + 1, z, reef ? "pink" : "hot");
            }
          }
          if (random() < 0.028)
            b.box(x, bottom - 3, z, 1, 4, 1, reef ? "ice" : "gold");
        }
      if (reef) {
        crystal(b, side * 7, -2, 0, 8, i % 2 ? "pink" : "aqua");
        b.box(-1, 2, -2, 3, 1, 6, "aqua");
      } else {
        tree(b, 0, 0, 0, 6, true);
        if (i === 4) house(b, 7, 1, -1);
        for (const dx of [-3, 0, 3]) {
          b.box(dx - 4 * side, -8, 6, 2, 2, 2, "gold");
          b.cells.get(key(dx - 4 * side, -7, 7))!.oreId = 601;
        }
      }
      bodies.set("shelf" + side + ":" + i, b);
    }
  }
  for (let i = 0; i < 9; i++) {
    const b = new Body(new V(), 0.105);
    const bot = i % 3 === 0;
    b.box(-1, 0, -1, 3, 3, 3, bot ? "steel" : "white");
    b.box(-1, 3, -1, 3, 2, 3, bot ? "gold" : "red");
    b.box(-1, 3, 1, 3, 1, 1, "aqua");
    for (const s of [-1, 1]) {
      b.box(2 * s, 0, 0, 1, 3, 1, "steel");
      b.box(s, -2, 0, 1, 2, 1, bot ? "aqua" : "night");
    }
    bodies.set("crew" + i, b);
  }
  const lift = new Body(new V(21, 4, -28), 0.28);
  lift.box(-2, -14, -2, 5, 5, 5, "wood");
  lift.box(-2, -13, 3, 5, 1, 1, "gold");
  lift.box(0, -9, 0, 1, 10, 1, "night");
  lift.box(-2, 0, -1, 5, 2, 3, "orange");
  bodies.set("hoist", lift);
}
