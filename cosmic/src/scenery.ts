import { Vector3 as V, Group } from "three";
import { Body, rng, tree, fighter } from "./vox";
import { View, solid, zone } from "./render";
import { Game } from "./game";
export function decorate(view: View) {
  const scene = new Group();
  scene.visible = false;
  view.scene.add(scene);
  const { cubes, lights, camera } = view,
    r = rng(318),
    clouds = new Group(),
    rocks = new Group();
  scene.add(clouds, rocks);
  for (let i = 0; i < 16; i++) {
    const b = new Body(new V(), 1.17);
    for (let j = 0; j < 6; j++) {
      const cx = Math.round(r() * 22),
        cy = Math.round(r() * 4),
        rad = 2 + r() * 3;
      for (let x = -5; x <= 5; x++)
        for (let y = -5; y <= 5; y++)
          for (let z = -3; z <= 3; z++)
            if (x * x + y * y + z * z * 2 < rad * rad)
              b.put(
                cx + x,
                cy + y,
                z,
                cy + y > 4 ? "haze" : cy + y > 0 ? "cloud" : "dusk",
              );
    }
    const m = solid(b);
    m.position.set(
      (i % 2 ? 1 : -1) * (i < 9 ? 44 + r() * 44 : r() * 66) - 11,
      i < 6 ? -31 - r() * 8 : i < 9 ? -12 + r() * 5 : -40 + r() * 9,
      -91 - r() * 9,
    );
    clouds.add(m);
  }
  for (let i = 0; i < 36; i++) {
    const b = new Body(new V(), 0.24 + r() * 0.43);
    for (let x = -5; x <= 5; x++)
      for (let z = -5; z <= 5; z++) {
        const d = Math.hypot(x, z);
        if (d <= 5)
          for (let y = 0; y >= -6 + d - r() * 2; y--)
            b.put(x, y, z, y === 0 ? "grass" : y === -2 ? "light" : "rock");
      }
    if (i % 3 === 0) tree(b, 0, 1, 0, 3);
    const a = solid(b);
    a.position.set(
      (i % 2 ? 1 : -1) * (18 + r() * 69),
      i % 4 < 2 ? 6 + r() * 35 : -9 - r() * 35,
      -60 - r() * 32,
    );
    rocks.add(a);
  }
  const planet = new Group(),
    ball = new Body(new V(), 0.87),
    ring = new Body(new V(), 0.87);
  for (let x = -14; x <= 14; x++)
    for (let y = -14; y <= 14; y++)
      for (let z = -14; z <= 14; z++)
        if (Math.hypot(x, y, z) < 14)
          ball.put(
            x,
            y,
            z,
            y > 9
              ? "cream"
              : y % 6 < -2
                ? "deep"
                : y % 5 === 0
                  ? "rose"
                  : y > 4
                    ? "pink"
                    : y > 0
                      ? "rose"
                      : "rock",
          );
  for (let x = -26; x <= 26; x++)
    for (let z = -26; z <= 26; z++) {
      const d = Math.hypot(x, z);
      if (d > 17 && d < 25 && (d < 21 || d > 22))
        ring.put(x, 0, z, d < 20 ? "cream" : "pink");
    }
  const moonBody = new Body(new V(), 0.35);
  for (const c of ball.cells.values())
    moonBody.put(c.x, c.y, c.z, r() < 0.08 ? "ice" : "grey");
  const moon = solid(moonBody);
  scene.add(moon);
  const sphere = solid(ball),
    rings = solid(ring);
  planet.add(sphere, rings);
  scene.add(planet);
  planet.rotation.set(0.22, 0, 0.29);
  const sails = [-7, 6].map((x) => {
    const b = new Body(new V(), 0.28);
    for (let j = 0; j < 4; j++)
      for (let i = 1; i <= 12; i++)
        for (let k = 0; k < (i > 3 ? 3 : 1); k++) {
          const angle = (j * Math.PI) / 2;
          b.put(
            Math.round(i * Math.cos(angle) - k * Math.sin(angle)),
            Math.round(i * Math.sin(angle) + k * Math.cos(angle)),
            0,
            k === 0 ? "wood" : i > 10 ? "red" : "white",
          );
        }
    b.box(-1, -1, 0, 3, 3, 2, "gold");
    const a = solid(b);
    scene.add(a);
    a.position.set(18 + x * 0.59, 5.61, -26.15);
    return a;
  });
  const freighter = solid(fighter());
  scene.add(freighter);
  const convoy = Array.from({ length: 4 }, () => {
    const m = freighter.clone();
    m.visible = false;
    view.scene.add(m);
    return m;
  });
  const v = new V();
  return (g: Game, t: number, quality: number, arena = false) => {
    if (arena) {
      for (const m of convoy) m.visible = false;
      scene.visible = true;
      planet.visible = moon.visible = rocks.visible = freighter.visible = false;
      for (const a of sails) a.visible = false;
      clouds.position.copy(camera.position);
      clouds.position.y -= 5;
      return;
    }
    planet.visible = moon.visible = rocks.visible = true;
    for (let i = 0; i < convoy.length; i++) {
      const m = convoy[i],
        sign = i % 2 ? 1 : -1;
      m.visible = i < 2 || g.voyage.sector === 10;
      if (!m.visible) continue;
      const x = sign * (((t * (5 + i * 1.2) + i * 28) % 118) - 59);
      m.position.set(
        x,
        (i < 2 ? 11 : 3) + Math.sin(t * 0.72 + i) * 1.2,
        g.pos.z - 43 - i * 5,
      );
      m.rotation.set(0, (-sign * Math.PI) / 2, 0.08 * Math.sin(t + i));
      m.scale.setScalar(0.72);
      for (let k = 0; k < 7; k++)
        lights.addOne(
          v.copy(m.position).setX(x - sign * (1 + k * 0.49)),
          i % 2 ? "aqua" : "hot",
          1.35 - k * 0.15,
          0,
          0.73,
        );
    }
    scene.visible = !g.voyage.outer;
    if (!scene.visible) return;
    const p = camera.position,
      z = g.pos.z;
    const honey = Math.max(0, 1 - Math.abs(zone.value - 1));
    clouds.position.copy(p);
    clouds.position.y -= honey * 6;
    planet.rotation.z = 0.29 + honey * 0.12;
    planet.rotation.x = 0.22 + honey * 0.079;
    clouds.position.x -= p.x * 0.14;
    clouds.position.y -= p.y * 0.12;
    rocks.position.copy(p);
    rocks.position.x -= p.x * 0.3;
    rocks.position.y -= p.y * 0.22;
    rocks.position.z += Math.sin(z * 0.03) * 6;
    rocks.children.forEach(
      (a, i) => (a.visible = (quality === 0 || i < 13) && a.position.y < 20),
    );
    clouds.rotation.y = Math.sin(t * 0.06) * 0.11;
    // Each distant body stays on its own bearing while the route passes underneath.
    const reef = Math.max(0, 1 - Math.abs(zone.value - 2));
    planet.position
      .copy(p)
      .add(
        new V(-75 - reef * 95 - honey * 4, 22 + reef * 24 - honey * 4, -115),
      );
    planet.scale.setScalar(0.96 - honey * 0.09);
    sphere.rotation.y = t * 0.033;
    moon.position.copy(p).add(new V(19, 12 + (1 - reef) * 60, -111));
    moon.rotation.y = -t * 0.05;
    lights.addOne(planet.position, "pink", 62, 0, 0.48);
    lights.addOne(moon.position, "ice", 28, 0, 0.62);
    for (const a of sails) {
      a.visible = z > -100;
      a.rotation.z = t * 0.82;
    }
    if (z > -92) {
      for (let i = 0; i < 135; i++) {
        const f = (t * 1.35 + i * 0.103) % 2,
          x = -17 + ((i % 6) - 1) * 0.54;
        cubes.addOne(
          new V(
            x + Math.sin(i) * f * f * 0.18,
            1.35 - f * f * 5,
            -13 + f * 1.8,
          ),
          i % 4 ? "aqua" : "ice",
          0.54 - f * 0.18,
          f * 0.16,
        );
      }
      lights.addOne(new V(-16, 1, -12), "aqua", 10, 0, 0.7);
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        lights.addOne(
          new V(5.75 * Math.cos(a), 5.75 * Math.sin(a), -41),
          "aqua",
          5,
          0,
          0.58,
        );
      }
    }
    if (Math.abs(z + 285) < 85) {
      for (let i = 0; i < (quality > 1 ? 35 : 88); i++) {
        const k = (t * 1.12 + i * 0.273) % 2;
        cubes.addOne(
          new V(
            8.7 + (i % 4) * 0.36 + k * k * 0.09,
            2.86 - 4.75 * k * k,
            -305 + k * 0.85,
          ),
          i % 3 ? "aqua" : "ice",
          0.33 - k * 0.09,
          k * 0.12,
        );
      }
      lights.addOne(new V(9.2, 1, -305), "aqua", 9, 0, 0.75);
      for (let i = 0; i < 54; i++) {
        const u = i * 3.72,
          w = t * 0.6 + u;
        const o = new V(
          13 * Math.sin(u),
          0.8 + Math.sin(w) * 2.4 + (i % 7),
          -262 - i * 0.8,
        );
        lights.addOne(o, i % 3 ? "pink" : "aqua", 1.24, 0, 0.65);
        cubes.addOne(o, "hot", 0.072, w);
      }
    }
    freighter.visible = z < -322;
    if (freighter.visible) {
      freighter.position.set(
        23 + Math.sin(t * 0.21) * 12,
        8 + Math.cos(t * 0.5),
        -432,
      );
      freighter.rotation.y = 1.2;
      // The port beacon orbit is decorative and never credits the hold.
      for (let i = 0; i < (quality ? 56 : 116); i++) {
        const a = i * 0.054 + t * 0.095,
          o = new V(
            23 * Math.cos(a),
            -5 + 3 * Math.sin(a + 0.82),
            -425 + 14 * Math.sin(a),
          );
        const big = i % 8 === 0;
        cubes.addOne(o, big ? "hot" : "orange", big ? 0.42 : 0.13, t + a);
        lights.addOne(o, "amber", big ? 2.6 : 1.3, 0, 0.93);
      }
      for (let j = 0; j < 4; j++) {
        const o = new V((-33 + j * 4) * 0.46, 0.8 + j * 1.84, -418 - j * 3.68);
        lights.addOne(o, "orange", 5, 0, 0.86);
      }
      for (const side of [-1, 1]) {
        for (let j = 0; j < 5; j++) {
          lights.addOne(
            new V(side * 4.1, 0.1, -421 - j * 2.2),
            "amber",
            2.3,
            0,
            0.55,
          );
          lights.addOne(
            new V(side * 3.55, 3.35, -421 - j * 2.2),
            "orange",
            2,
            0,
            0.62,
          );
        }
        for (let i = 0; i < 3; i++)
          lights.addOne(
            new V(side * 5.1, -0.6, -419 + i * 5),
            "amber",
            2.1,
            0,
            0.58,
          );
      }
      lights.addOne(new V(0, 0.3, -430), "orange", 12, 0, 0.7);
      const y = 0.6 + Math.sin(t * 1.3) * 0.55;
      for (let i = 0; i < 12; i++)
        cubes.addOne(
          new V(19.45, 3.26 - (i * (3.26 - y)) / 12, -424.4),
          "night",
          0.16,
        );
      cubes.addOne(new V(19.45, y, -424.4), "orange", 1.6);
      for (const s of [-1, 1])
        for (let j = 0; j < 6; j++)
          lights.addOne(
            new V(s * 4.55, -1, -423 + j * 2.7),
            "aqua",
            4,
            0,
            0.24,
          );
      lights.addOne(new V(11.5, 8.6, -424), "hot", 5, 0, 1.2);
      lights.addOne(new V(11.5, 4.4, -422), "aqua", 7, 0, 0.5);
    }
  };
}
