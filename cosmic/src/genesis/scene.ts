import { Euler, Vector3 as V, Quaternion, MathUtils } from "three";
import {
  View,
  frontierLight,
  panoramic,
  blast,
  time,
  zone,
  chase,
  solid,
} from "../render";
import { weather } from "./frontier";
import { distanceMeshes } from "./distance";
import { key, rng, type M, type Body } from "../vox";
import { colors, honeyZ } from "./world";
import { Flight } from "./sim";
import { fracture, note } from "../audio";
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
type Chip = { p: V; v: V; m: M; r: number; life: number; spin: number };
export function createScene(f: Flight) {
  panoramic.value = 1;
  const view = new View(),
    camera = view.camera,
    canvas = view.renderer.domElement;
  const coarse = matchMedia("(pointer: coarse)").matches;
  const random = rng(817);
  const meshAt = distanceMeshes();
  const displayed = new WeakMap<Body, Body>();
  const trail: Chip[] = [],
    chips: Chip[] = [];
  const motes = Array.from(
    { length: 380 },
    () => new V((random() - 0.5) * 100, (random() - 0.5) * 55, -random() * 85),
  );
  const orbit = { yaw: 0, pitch: 0, held: false },
    rotation = new Euler(),
    look = new Quaternion();
  const follow = f.q.clone();
  const budgets = [500, 1500, 4000];
  let mode = coarse ? 0 : 1,
    baseFov = 42;
  function profile(i: number) {
    mode = i;
    scale = 1;
    view.ultra = i > 0;
    view.quality = 0;
    resize();
  }
  let ship = solid(f.ship),
    old = f.ship;
  let age = 8,
    shake = 0,
    large = false,
    scale = 1;
  view.scene.add(ship);
  document.body.prepend(canvas);
  view.ultra = !coarse;
  function resize() {
    const w = innerWidth,
      h = innerHeight;
    camera.aspect = w / h;
    baseFov =
      w < h
        ? 63
        : MathUtils.clamp(
            (2 * Math.atan(0.84 / camera.aspect) * 180) / Math.PI,
            34,
            47,
          );
    camera.fov = baseFov;
    camera.updateProjectionMatrix();
    view.renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        Math.sqrt([1350000, 2600000, 5100000][mode] / (w * h)),
      ) * scale,
    );
    view.renderer.setSize(w, h);
  }
  resize();
  addEventListener("resize", resize);
  f.impact = (p, cells, s, big) => {
    if (cells.length === 0) return;
    large = big;
    age = 0;
    shake = reduced.matches ? 0 : big ? 0.22 : 0.074;
    blast.value.set(p.x, p.y, p.z, 1);
    view.sparks.position.set(0, 0, 0);
    view.sparks.material.uniforms.origin.value.copy(p);
    view.sparks.material.uniforms.power.value = big ? 2.1 : 1.12;
    fracture(big);
    const count = Math.min(big ? 190 : 75, cells.length * 4 + 7);
    for (let i = 0; i < count; i++) {
      const v = new V().randomDirection();
      const a = cells[i % cells.length];
      const gold = a.oreId !== undefined || i % 5 === 0;
      chips.push({
        p: p.clone().addScaledVector(v, s * 0.63),
        v: v.multiplyScalar((big ? 24 : 16) * (0.2 + 0.8 * Math.random())),
        life: 0.55 + Math.random() * (big ? 2.5 : 1.2),
        r: (0.09 + Math.random() * 0.39) * Math.min(1.3, s),
        m: gold ? "amber" : a.m,
        spin: Math.random() * 12 - 6,
      });
    }
    if (big && s > 3) {
      for (let j = 0; j < budgets[mode] * 0.69; j++) {
        const pos = p
          .clone()
          .add(
            new V(
              (Math.random() - 0.5) * 5,
              (Math.random() - 0.5) * 68,
              (Math.random() - 0.5) * 43,
            ),
          );
        const v = new V()
          .randomDirection()
          .multiplyScalar(2 + Math.random() * 7);
        v.z += 9;
        chips.push({
          p: pos,
          v,
          life: 3 + Math.random() * 1.5,
          r: 0.14 + Math.random() ** 4 * (mode === 0 ? 2.2 : 1.55),
          m: j % 3 === 0 ? "amber" : j % 2 ? "rock" : "deep",
          spin: Math.random() * 6 - 3,
        });
      }
    }
    if (chips.length > budgets[mode])
      chips.splice(0, chips.length - budgets[mode]);
  };
  let lastPing = -1;
  f.ping = (i) => {
    if (f.s.clock - lastPing > 0.055) {
      note(560 + i * 135, 1010 + i * 195, 0.15, 0.069);
      lastPing = f.s.clock;
    }
  };
  let frames = 0,
    spent = 0,
    trailDelay = 0,
    lastShot = 0;
  function draw(dt: number, title = false) {
    const { p, q, s } = f;
    if (dt > 0 && dt < 0.15) {
      frames++;
      spent += dt;
      if (frames >= 90) {
        if (spent / frames < 0.019 && scale < 1) {
          scale = Math.min(1, scale + 0.045);
          resize();
        } else if (spent / frames > 0.027 && scale > 0.65) {
          scale *= 0.84;
          resize();
        } else if (spent / frames > 0.034) view.quality = 2;
        frames = spent = 0;
      }
    }
    time.value += dt * (reduced.matches ? 0.35 : 1);
    frontierLight.value.set(
      weather(p.z),
      s.fault / 60,
      s.done[4] === 16 ? f.departure / 3 : 0,
      MathUtils.smoothstep(-p.z, 1300, 2600),
    );
    const t = time.value;
    zone.value =
      1 + 2 * (1 - MathUtils.smoothstep(Math.abs(p.z + 40), 40, 210));
    const fast = f.boostOn && f.speed > 2 && !reduced.matches;
    const next = baseFov + (fast ? 3 : 0);
    camera.fov += (next - camera.fov) * (1 - Math.exp(-dt * 6));
    camera.updateProjectionMatrix();
    if (!dt || reduced.matches || follow.angleTo(q) > 0.78) follow.copy(q);
    else follow.slerp(q, 1 - Math.exp(-dt * (s.auto ? 19 : 12)));
    if (!orbit.held) {
      const decay = reduced.matches ? 0 : Math.exp(-dt * 9);
      orbit.yaw *= decay;
      orbit.pitch *= decay;
    }
    look
      .setFromEuler(rotation.set(orbit.pitch, orbit.yaw, 0, "YXZ"))
      .premultiply(follow);
    const roll = new Quaternion().setFromAxisAngle(new V(1, 0, 0), -0.082);
    const d =
      camera.aspect < 1
        ? 13.4
        : MathUtils.clamp(
            (11.5 * 0.84) /
              (Math.tan((baseFov * Math.PI) / 360) * camera.aspect),
            9.6,
            14.7,
          );
    const pull =
      !reduced.matches && s.done[4] === 16 && f.departure > 0
        ? Math.sin((Math.PI * f.departure) / 3)
        : 0;
    camera.position
      .set(0, d * (title ? 0.186 : 0.247) + pull * 0.55, d + pull * 1.85)
      .applyQuaternion(look)
      .add(p);
    camera.quaternion.copy(look).multiply(roll);
    camera.position.x += shake * Math.sin(t * 171);
    camera.position.y += shake * Math.cos(t * 123);
    shake *= Math.exp(-dt * 11);
    chase.value.set(p.x, p.y, p.z, 1);
    camera.updateMatrixWorld();
    if (f.ship !== old || f.ship.dirty.size) {
      ship.geometry.dispose();
      ship.geometry = solid(f.ship).geometry;
      f.ship.dirty.clear();
      old = f.ship;
    }
    ship.position.copy(p);
    ship.position.y += Math.sin(t * 2.1) * 0.041;
    ship.quaternion.copy(f.ship.q);
    const a = f.boostOn && f.speed > 2;
    if (lastShot !== f.firing) {
      note(240, 72, 0.098, 0.061, "triangle");
      lastShot = f.firing;
    }
    view.lens.material.uniforms.velocity.value =
      a && !reduced.matches ? 0.25 : 0;
    view.lens.material.uniforms.hit.value = f.bump;
    age += dt;
    blast.value.w =
      Math.max(0, 1 - age * (large ? 1.26 : 3.4)) * (large ? 2.4 : 1.24);
    view.sparks.visible = age < 1;
    view.sparks.material.uniforms.age.value = age;
    if (age < 0.85) {
      const loc = new V(blast.value.x, blast.value.y, blast.value.z);
      view.lights.addOne(
        loc,
        "orange",
        large ? 28 : 12,
        0,
        2 * Math.exp(-age * 5),
      );
      if (!reduced.matches)
        for (let j = 0; j < 54; j++) {
          const theta = (j / 54) * Math.PI * 2;
          const pos = new V(Math.cos(theta), Math.sin(theta), 0)
            .applyQuaternion(q)
            .multiplyScalar(Math.sqrt(age) * (large ? 13 : 5.5))
            .add(loc);
          view.lights.addOne(
            pos,
            "hot",
            large ? 3 : 1.1,
            0,
            Math.exp(-age * 6),
          );
        }
    }
    for (const group of [chips, trail])
      for (let j = group.length - 1; j >= 0; j--) {
        const e = group[j];
        e.life -= dt;
        if (e.life <= 0) {
          group.splice(j, 1);
          continue;
        }
        e.p.addScaledVector(e.v, dt);
        const engine = group === trail;
        const size = e.r * Math.min(1, e.life * (engine ? 3 : 2));
        if (engine || e.m === "amber" || e.m === "aqua") {
          view.cubes.addOne(e.p, e.m, size, e.spin * t);
          view.lights.addOne(e.p, e.m, size * 5, 0, engine ? 0.29 : 0.65);
        } else view.stones.addOne(e.p, e.m, size, t * e.spin);
      }
    trailDelay -= dt;
    for (const side of [-1, 1]) {
      const pos = new V(side * 0.768, -0.128, 1.65)
        .applyQuaternion(ship.quaternion)
        .add(ship.position);
      view.lights.addOne(pos, "aqua", a ? 2.3 : 1.45, 0, 1.25);
      view.lights.addOne(pos, "jet", 0.52);
      const lamp = new V(side * 1.45, 0.01, 0.91)
        .applyQuaternion(ship.quaternion)
        .add(ship.position);
      view.lights.addOne(lamp, "orange", 0.82, 0, 1.1);
      if (trailDelay <= 0 && dt)
        trail.push({
          p: pos,
          v: new V(0, 0, a ? 13 : 8).applyQuaternion(q),
          m: s.stars >= 8 ? "pink" : "aqua",
          life: 0.42,
          r: a ? 0.194 : 0.146,
          spin: 0.17,
        });
    }
    if (trailDelay <= 0) trailDelay = 0.083;
    for (const b of f.shots) {
      view.cubes.addOne(b.p, "hot", 0.44, t * 5, 1.3);
      view.lights.addOne(b.p, "amber", 2.6, 0, 1.55);
      for (let j = 1; j <= 3; j++)
        view.cubes.addOne(
          b.p.clone().addScaledVector(b.v, -j * 0.44),
          "orange",
          0.3 - j * 0.063,
          t * 5,
        );
    }
    for (const l of f.loot) {
      const m = colors[l.id % 100];
      if (
        !reduced.matches &&
        l.age > 0.34 &&
        l.p.distanceToSquared(p) < 96 ** 2
      ) {
        const tangent = l.p.clone().sub(p).normalize();
        for (let j = 1; j <= 4; j++)
          view.cubes.addOne(
            l.p.clone().addScaledVector(tangent, j * 0.51),
            m,
            0.32 - 0.063 * j,
            t,
          );
      }
      view.cubes.addOne(l.p, m, 0.74, l.age * 2);
      view.lights.addOne(l.p, m, 3.4, 0, 0.54);
    }
    for (const v of motes) {
      v.z += dt * f.speed;
      if (v.z > 5) v.z -= 85;
      if (v.z < -80) v.z += 85;
      const w = v.clone().applyQuaternion(q).add(p);
      view.cubes.addOne(w, "ice", 0.032, 0, 0.93, a ? 0.12 : 0.035);
    }
    if (s.target >= 0 && s.target < 5 && p.distanceTo(f.focus) < 110)
      view.lights.addOne(f.focus, "hot", 11, 0, 0.76 + 0.3 * Math.sin(t * 4));
    for (const [id, b] of f.bodies) {
      if (!(
        id.startsWith("signal") ||
        id.startsWith("ruin") ||
        id.startsWith("outcrop") ||
        id.startsWith("part") ||
        (s.scanner && id.startsWith("drift"))
      ))
        continue;
      if (
        b.p.distanceToSquared(p) > (90 + 18 * s.scanner) ** 2 ||
        b.cells.size > 6500
      )
        continue;
      for (const c of b.cells.values()) {
        if (c.oreId === undefined || c.oreId < 600) continue;
        const marker = b.world(c);
        marker.z += b.s * 2;
        view.lights.addOne(
          marker,
          c.oreId >= 1000 ? "amber" : "mint",
          6 + s.scanner,
          0,
          0.71 + 0.48 * Math.sin(t * 5),
        );
      }
    }
    const raid = f.raid();
    if (raid?.attackers.length) {
      const beacon = raid.wreck.world(new V(0, 5, 0));
      view.lights.addOne(beacon, "hot", 10, 0, 0.78);
      for (const i of raid.attackers) {
        const a = f.bodies.get("raider" + i)!;
        view.lights.addOne(a.p, "nova", 8, 0, 1);
        const phase = (s.clock * 0.65 + i * 0.43) % 1;
        for (let k = 0; k < 3; k++) {
          const pos = a.p.clone().lerp(beacon, Math.max(0, phase - 0.027 * k));
          view.cubes.addOne(pos, "pink", 0.56 - 0.14 * k, t * 4);
          view.lights.addOne(pos, "nova", 2.7, 0, 0.95);
        }
        view.lights.addOne(beacon, "pink", 8, 0, phase ** 10);
      }
    }
    const base = f.bodies.get("Haven")!;
    if (p.distanceTo(base.p) < 110 && base.cells.size)
      for (const z of [-39, -21, -12, 12, 21, 39])
        for (const x of [-9, 9]) {
          view.lights.addOne(base.world(new V(x, 4, z)), "amber", 4.6, 0, 0.86);
        }
    if (Math.abs(p.z - honeyZ) < 150 && s.done[4] !== 16) {
      const b = f.bodies.get("Honeycore")!;
      if (b.cells.size)
        for (const i of [-1, 1])
          for (let j = 0; j < 7; j++) {
            view.lights.addOne(
              b.world(new V(3 * i, j - 3, 12)),
              "orange",
              15,
              0,
              0.18,
            );
          }
    }
    for (const [id, b] of f.bodies) {
      if (!id.startsWith("gate") || p.distanceToSquared(b.p) > 140 ** 2)
        continue;
      if (b.cells.get(7 * 512)?.oreId === 900)
        view.lights.addOne(b.world(new V(0, 7, 0)), "amber", 6, 0, 1.1);
    }
    for (const [id, b] of f.bodies) {
      if (b.p.distanceToSquared(p) > 100 ** 2) continue;
      if (id.startsWith("meteor") && b.cells.size) {
        const target = f.bodies.get("outcrop" + id.slice(6))!;
        if (b.p.distanceTo(target.p) < 59.95)
          for (let j = 0; j < 15; j++) {
            const pos = b.p
              .clone()
              .add(new V(0.23 * Math.sin(t * 7 + j), j * 0.83, j * 0.62));
            view.cubes.addOne(
              pos,
              j < 4 ? "hot" : "orange",
              0.82 - j * 0.05,
              t + j,
            );
            view.lights.addOne(pos, "orange", 5, 0, 0.74 - j * 0.047);
          }
      }
      if (id.startsWith("comet") && !f.changes.has(id)) {
        for (let j = 0; j < 30; j++) {
          const d = (j + t * 12) % 30,
            loc = b.world(new V(0.7 * Math.sin(j * 5), Math.cos(j), d * 1.4));
          view.cubes.addOne(loc, "aqua", 0.51 - d * 0.015, t);
          view.lights.addOne(loc, "ice", 5, 0, 0.45 - d * 0.014);
        }
      }
      if (id.startsWith("cliff")) {
        const side = Math.sign(b.p.x);
        const lava = id === "cliff-1:1";
        for (let j = 0; j < 22; j++) {
          const y = 7 - ((j * 4.79 + t * (lava ? 5 : 11)) % 21),
            z = (j % 3) - 1;
          if (!b.cells.has(key(-11 * side, Math.round(y), z))) continue;
          const pos = b.world(new V(-11.6 * side, y, z + 0.3 * Math.sin(j)));
          view.cubes.addOne(
            pos,
            lava ? "amber" : "ice",
            0.12 + (j % 5) * 0.04,
            j,
          );
          if (j % 3 === 0)
            view.lights.addOne(pos, lava ? "orange" : "aqua", 5, 0, 0.42);
        }
      }
      if (id.startsWith("cargo") && !f.changes.has(id))
        for (const side of [-1, 1])
          view.lights.addOne(
            b.world(new V(side * 2, 1, 6)),
            "aqua",
            2,
            0,
            0.84,
          );
    }
    // The renderer builds distant geometry over several frames. Keep the
    // previous mesh visible until every chunk of the replacement is ready.
    const drawList: Body[] = [];
    for (const b of f.nearby) {
      const mesh = meshAt(b, camera.position);
      const previous = displayed.get(b);
      const staging =
        !!previous &&
        previous !== mesh &&
        view.meshes.has(previous) &&
        mesh.dirty.size > 0;
      mesh.preparing = staging;
      if (staging) drawList.push(previous);
      else displayed.set(b, mesh);
      drawList.push(mesh);
    }
    view.sync(drawList);
    view.draw();
  }
  return { view, draw, canvas, profile, orbit };
}
