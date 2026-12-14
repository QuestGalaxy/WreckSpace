import { Vector3 as V, Euler, Quaternion } from "three";
import type { Game } from "./game";
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
import { massif, origin, terrain, tau, pigments } from "./massif";
import { type Body, type M } from "./vox";
import { note, fracture, hum } from "./audio";
import { input, keys } from "./input";
import type { View } from "./render";
export const realms = ["AMBER CROWN", "PRISM TIDES", "EVENT HORIZON"];
export const titles = ["Honey Titan", "Prism Heart", "Void Core"];
export class Titans {
  stage = 0;
  phase = 0;
  clock = 0;
  transition = 0;
  retry = false;
  angle = 0;
  savedCargo = 0;
  prepared?: { terrain: Body[]; rock: ReturnType<typeof massif> };
  warm: Body[] = [];
  prepare() {
    const next = this.retry ? this.stage : this.stage + 1;
    this.prepared = { terrain: terrain(next), rock: massif(next) };
    this.warm = [
      ...this.prepared.terrain,
      ...this.prepared.rock.parts,
      this.prepared.rock.core,
    ];
    for (const b of this.warm) b.preparing = true;
  }
  hp = 0;
  timer = 0;
  warning = 0;
  hazard = new V();
  mark = new V();
  cooldown = 0;
  nextHeal = 0;
  checkpoint = 0;
  terrain: Body[] = [];
  rock!: ReturnType<typeof massif>;
  get n() {
    return this.rock.parts.length;
  }
  get limit() {
    return this.phase === this.n
      ? this.stage === 2
        ? 31
        : 21
      : [10, 11, 12][this.stage];
  }
  get color(): M {
    return this.stage === 1
      ? this.phase % 2
        ? "pink"
        : "aqua"
      : pigments[this.stage];
  }
  get remaining() {
    return (this.n - this.phase + this.hp / this.limit) / (this.n + 1);
  }
  get open() {
    return (
      this.stage !== 1 || this.clock % 3.75 < 2.82 || this.phase === this.n
    );
  }
  get hint() {
    if (this.transition)
      return this.retry
        ? "Recharging shield"
        : titles[this.stage] + "  •  +" + [600, 900, 1400][this.stage];
    if (this.warning > 0)
      return this.stage === 1
        ? "Leave the red lane • Up or down"
        : "Leave the red lane • Left or right";
    if (!this.open) return "Prism closed • Fire when the color changes";
    if (this.phase === this.n) return "Core exposed • Finish it";
    if (this.stage === 2 && !this.cooldown)
      return "Tap bolt to stop regeneration";
    return [
      "Fire at the glowing vein",
      "Break the crystal layer",
      "Gravity active • Keep firing",
    ][this.stage];
  }
  start(g: Game, stage = 0) {
    this.stage = stage;
    this.phase =
      this.angle =
      this.clock =
      this.transition =
      this.warning =
      this.cooldown =
        0;
    if (stage > 0) note(196 + stage * 88, 784, 1.1, 0.08, "triangle");
    this.timer = 3.65;
    this.nextHeal = 5;
    this.retry = false;
    this.checkpoint = g.arcade.bonus;
    this.savedCargo = g.hold.items.length;
    for (const b of this.warm) b.preparing = false;
    g.arcade.timer = 0;
    g.fractureTime = 0;
    this.rock = this.prepared?.rock ?? massif(stage);
    this.terrain = this.prepared?.terrain ?? terrain(stage);
    this.warm = [];
    this.prepared = undefined;
    this.hp = this.limit;
    g.bodies = [...this.rock.parts, this.rock.core];
    g.pos.set(0, 0, 0);
    g.prev.copy(g.pos);
    g.safe.copy(g.pos);
    g.shots = [];
    g.dust = [];
    g.powers.vortex = 0;
    g.flashes = [];
    g.drops = [];
    g.arcade.gates = [];
    g.hp = 100;
    g.turn = g.tilt = g.bank = g.speed = g.charge = g.held = 0;
    g.mag = g.boost = g.dash = g.pull = g.slip = g.hurt = 0;
    g.arcade.chain = g.arcade.comboLeft = 0;
    this.place(0);
  }
  place(dt: number) {
    const { parts, core } = this.rock;
    this.angle += dt * [0.12, -0.19, 0.25][this.stage];
    for (let j = 0; j < this.n; j++) {
      const b = parts[j],
        a = (j * tau) / this.n + this.angle;
      if (j < this.phase || (this.transition && !this.retry)) {
        b.p.addScaledVector(b.v, dt);
        b.q.multiply(
          temp.setFromEuler(new Euler(dt * 0.32, dt * Math.cos(a), dt * 0.64)),
        );
        continue;
      }
      const spread =
        this.stage === 2
          ? 1.9 + Math.sin(this.clock * 2 + j) * 0.65
          : 0.34 + 0.19 * Math.sin(this.clock * 1.8 + j);
      b.p
        .set(
          Math.cos(a) * spread,
          Math.sin(a) * spread,
          0.25 * Math.sin(j + this.clock),
        )
        .add(origin);
      b.q.setFromEuler(
        new Euler(
          0.06 * Math.sin(this.clock + j),
          0.06 * Math.cos(this.clock + j),
          this.angle,
        ),
      );
    }
    core.q.setFromEuler(new Euler(0.24, this.clock * 0.35, this.angle));

    if (this.phase === this.n) this.mark.copy(origin).add(new V(0, 0, 4.45));
    else {
      const x = [9, 7.2, 12][this.stage],
        y = [5.2, 5, 8][this.stage];
      this.mark
        .set(
          x * Math.cos((this.phase * tau) / this.n),
          y * Math.sin((this.phase * tau) / this.n),
          this.stage === 2 ? 4.5 : 6.5,
        )
        .applyQuaternion(parts[this.phase].q)
        .add(parts[this.phase].p);
    }
  }
  burst(g: Game, p: V, major: boolean) {
    const r = g.random;
    g.flashes.push({
      p: p.clone(),
      m: this.color,
      big: major,
      life: major ? 0.7 : 0.23,
    });
    if (major) {
      g.rumble = 0.19;
      g.fractureTime = 1.85;
      g.arcade.slow = 0.48;
      fracture(true);
      if (g.vibration) navigator.vibrate?.([22, 22, 35]);
    }
    for (let i = 0; i < (major ? 164 : 8) && g.dust.length < 360; i++) {
      const v = new V(r() - 0.5, r() - 0.43, r() - 0.28)
        .normalize()
        .multiplyScalar((major ? 18 : 7) * (0.24 + r()));
      if (major && i < 16) v.z += 14;
      g.dust.push({
        p: p.clone(),
        v,
        m: i % 3 === 0 ? this.color : i % 2 ? "deep" : "rock",
        size: (major ? 0.12 : 0.04) + r() ** 2 * (major ? 0.66 : 0.19),
        life: major ? 1.25 + r() * 1.6 : 0.34 + r() * 0.4,
      });
    }
  }
  hit(g: Game, p: V, mega: boolean) {
    if (this.transition) return;
    if (!this.open) {
      if (!g.flashes.length)
        g.flashes.push({ p: p.clone(), m: "ice", life: 0.2, big: false });
      return;
    }
    const crit = g.impactFX.hit(g, p, mega);
    g.arcade.chain = Math.min(12, 1 + g.arcade.chain);
    g.arcade.comboLeft = 2.25;
    const face = this.rock.parts[this.phase] ?? this.rock.core;
    if (Math.ceil(this.hp) % 4 === 0) {
      const local = p
        .clone()
        .sub(face.p)
        .applyQuaternion(face.q.clone().invert())
        .divideScalar(face.s)
        .round();
      face.dig(
        { x: local.x, y: local.y, z: local.z, m: this.color },
        mega ? 3.25 : 1.74,
      );
    }
    this.hp -=
      ((crit ? 2 : 0) + (mega ? 4 : g.powers.active.has("chain") ? 1.6 : 1)) *
      (g.powers.active.has("triple") ? 0.56 : 1);
    this.burst(g, p, false);
    note(530 + this.phase * 67, 138, 0.1, 0.05, "triangle");
    if (this.hp > 0) return;
    const b = this.rock.parts[this.phase];
    this.burst(g, this.mark, true);
    if (b) {
      const vector = this.mark.clone().sub(origin);
      vector.z = 0;
      b.v.copy(vector.normalize().multiplyScalar(8));
      b.v.z = 2;
      const local = this.mark
        .clone()
        .sub(b.p)
        .applyQuaternion(b.q.clone().invert())
        .multiplyScalar(1 / b.s)
        .round();
      b.dig({ x: local.x, y: local.y, z: local.z, m: this.color }, 3.6);
      this.phase++;
      this.hp = this.limit;
      for (let i = 0; i < 2; i++)
        g.add(
          this.mark.clone().add(new V(i % 2, (i >> 1) - 1, 1)),
          g.powers.active.has("rare") && i === 0
            ? "nova"
            : this.stage === 0
              ? "amber"
              : this.stage === 1
                ? "aqua"
                : "pink",
        );
      g.arcade.bonus += 15;
      this.place(0);
    } else {
      g.bodies = g.bodies.filter((x) => x !== this.rock.core);
      this.hp = 0;
      this.transition = 2.55;
      this.warning = 0;
      g.shots = [];
      g.arcade.bonus += [600, 900, 1400][this.stage];
      for (let i = 0; i < 2; i++)
        g.add(
          origin.clone().add(new V(Math.sin(i) * 3, Math.cos(i) * 3, 2)),
          "nova",
        );
      g.pull = 3;
    }
  }
  step(g: Game, dt: number, x: number, y: number, sense: number) {
    this.clock += dt;
    this.place(dt * (g.arcade.slow > 0 ? 0.4 : 1));
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (g.pull > 0) this.cooldown = 2;
    if (this.transition > 0) {
      if (
        (this.retry || this.stage < 2) &&
        !this.prepared &&
        this.transition < 2.1
      )
        this.prepare();
      this.transition -= dt;
      if (this.transition <= 0) {
        if (this.retry) {
          g.arcade.bonus = this.checkpoint;
          g.hold.items.length = this.savedCargo;
          this.start(g, this.stage);
        } else if (this.stage === 2) {
          g.dock = true;
          this.transition = 0.01;
        } else this.start(g, this.stage + 1);
      }
      return;
    }
    g.turn += (x - g.turn) * dt * 9;
    g.tilt += (y - g.tilt) * dt * 9;
    g.bank += (-g.turn * 0.56 - g.bank) * dt * 9;
    const v = (g.dash ? 14 : 8) * sense;
    g.pos.x = clamp(
      g.pos.x + (g.turn * v + g.slip) * dt + input.dx * 11,
      -7.2,
      7.2,
    );
    g.pos.y = clamp(g.pos.y - g.tilt * v * dt - input.dy * 9, -2.5, 2.5);
    g.slip *= 0.91;
    g.speed = g.dash ? 8 : 1;
    hum(g.speed);
    if (this.stage === 2 && !this.cooldown) {
      g.pos.multiplyScalar(1 - dt * 0.29);
      this.nextHeal -= dt;
      if (this.nextHeal <= 0) {
        this.nextHeal = 4;
        this.hp = Math.min(this.limit, this.hp + 7);
        const shell = this.rock.parts[this.phase] ?? this.rock.core;
        const a = this.mark
          .clone()
          .sub(shell.p)
          .applyQuaternion(shell.q.clone().invert())
          .divideScalar(shell.s)
          .round();
        shell.box(a.x - 1, a.y - 1, a.z - 1, 3, 3, 2, "deep");
        shell.box(a.x, a.y, a.z, 1, 1, 2, "nova");
        g.arcade.notify("Void Core  +7", 0.9);
      }
    }
    this.timer -= dt;
    if (this.timer <= 0) {
      this.warning = 1.48;
      this.hazard.copy(g.pos);
      this.timer = [4.85, 4.25, 3.63][this.stage];
      note(235, 648, 0.34, 0.075);
    }
    if (this.warning > 0) {
      this.warning -= dt;
      if (this.warning <= 0) {
        this.warning = 0;
        const danger =
          Math.abs(
            this.stage === 1
              ? g.pos.y - this.hazard.y
              : g.pos.x - this.hazard.x,
          ) < (this.stage === 1 ? 1.45 : 2.15);
        if (danger && !g.dash) {
          g.hp = Math.max(0, g.hp - 25);
          g.hurt = 1.4;
          this.burst(g, g.pos, false);
          note(180, 28, 0.33, 0.15);
          if (!g.hp) {
            this.retry = true;
            this.transition = 1.6;
            g.shots = [];
            return;
          }
        } else {
          if (g.dash && g.powers.active.has("meteor"))
            this.hit(g, this.mark, true);
          g.arcade.bonus += 35;
          g.arcade.notify("Dodge +35", 0.84);
          note(510, 1300, 0.24);
        }
      }
    }
    g.firing =
      input.fire || !!input.padFire || keys.has("Space") || g.fireQueued;
    g.fireQueued = false;
    if (g.firing) g.mine(g.pos, g.forward, dt);
    else g.charge = g.held = 0;
    for (const s of g.shots) {
      s.life -= dt;
      const dir = this.mark.clone().sub(s.p);
      if (dir.length() < 0.94) {
        s.life = 0;
        this.hit(g, this.mark, s.mega ?? false);
        if (this.transition) break;
      } else {
        s.dir.lerp(dir.normalize(), 0.32).normalize();
        s.p.addScaledVector(s.dir, 42 * dt);
      }
    }
    g.shots = g.shots.filter((s) => s.life > 0);
  }
}

const temp = new Quaternion();
export function drawTitans(g: Game, view: View, t: number, reduced: boolean) {
  const run = g.titans!,
    { lights, cubes, stones } = view,
    s = run.stage;
  const pulse = reduced ? 0 : Math.sin(6 * t);
  if (!run.transition) {
    if (s === 2 && !run.cooldown) {
      for (let i = 0; i < 82; i++) {
        const u = (i * 0.17 + t * 0.29) % 1,
          a = i * 2.4 + u * 2.3;
        const p = run.mark
          .clone()
          .add(
            new V(
              Math.cos(a) * 7,
              Math.sin(a) * 5,
              Math.sin(3 * i) * 6,
            ).multiplyScalar(1 - u),
          );
        stones.addOne(p, "deep", 0.12 + u * 0.16, a);
        lights.addOne(p, "nova", 0.83, 0, u * 0.76);
      }
    }
    const tint = run.open ? run.color : "slate";
    if (!run.open) {
      for (let i = 0; i < 48; i++) {
        const a = (tau * i) / 48 + t,
          r = 3 + 0.18 * Math.sin(6 * a);
        const p = run.mark
          .clone()
          .add(new V(r * Math.cos(a), r * Math.sin(a), 0.4));
        stones.addOne(p, "steel", 0.41, a);
        lights.addOne(p, "ice", 1.4, 0, 0.85);
      }
    }
    if (s === 2) {
      for (let j = 0; j < 85; j++) {
        const u = (j * tau) / 85 - t * 0.9;
        const o = origin
          .clone()
          .add(
            new V(
              5.35 * Math.cos(u),
              1.4 * Math.sin(u) + 0.9 * Math.cos(u),
              5.35 * Math.sin(u),
            ),
          );
        cubes.addOne(o, j % 3 ? "nova" : "pink", 0.126, u);
        lights.addOne(o, "nova", 1.72, 0, 0.78);
      }
    }
    const point = run.mark;
    lights.addOne(point, tint, 8, 0, 0.66 + pulse * 0.13);
    cubes.addOne(point, run.open ? "hot" : "steel", 1.45, t, 1.18);
    for (let i = 0; i < 16; i++) {
      const a = (tau * i) / 16 + t * 0.84;
      const q = new V(Math.cos(a) * 1.65, Math.sin(a) * 1.65, 0.14).add(point);
      cubes.addOne(q, tint, i % 4 === 0 ? 0.46 : 0.19, a);
      lights.addOne(q, tint, 1.7, 0, 0.74);
    }
    lights.addOne(
      origin.clone().add(new V(0, 0, 5)),
      run.color,
      18,
      0,
      s === 2 ? 0.62 : 0.49,
    );
  }
  if (run.warning > 0) {
    const v = run.hazard.clone(),
      isY = s === 1;
    for (let k = 0; k <= 32; k++) {
      const p = v.clone();
      p.z += 2 - k * 0.73;
      for (const side of [-1, 1]) {
        const q = p.clone();
        if (isY) q.y += side * 1.45;
        else q.x += side * 2.15;
        cubes.addOne(q, "red", 0.13, 0, 1.38);
        lights.addOne(q, "red", 1.7, 0, 1.1);
      }
    }
    const p = v.clone().lerp(origin, run.warning / 1.48);
    stones.addOne(p, "ruby", 1.6, t * 5);
    lights.addOne(p, "orange", 6, 0, 1.35);
    for (let i = 0; i < 11; i++)
      cubes.addOne(
        p
          .clone()
          .add(
            new V(
              0.71 * Math.sin(i + t * 3),
              0.71 * Math.cos(i + t * 3),
              -i * 0.3,
            ),
          ),
        "orange",
        0.36,
        t + i,
      );
  }
  for (let i = 0; i < (view.quality > 1 ? 100 : 194); i++) {
    const a = t * (s === 2 ? 0.31 : 0.074) + i * 2.4;
    const f = 1 + (i % 17) / 75;
    const p = new V(
      Math.cos(a) * (s === 2 ? 16 : 21) * f,
      Math.sin(a) * (s === 1 ? 10 : 4.6) * f,
      Math.sin(a) * 10 + Math.sin(18 * i),
    );
    p.applyAxisAngle(new V(0, 0, 1), s === 2 ? -0.33 : 0.26).add(origin);
    const m = s === 1 && i % 2 ? "pink" : run.color;
    cubes.addOne(p, m, i % 11 === 0 ? 0.55 : 0.12, a);
    lights.addOne(p, m, i % 11 === 0 ? 3 : 1.36, 0, s === 2 ? 1.03 : 0.6);
  }
  for (let i = 0; i < 64; i++) {
    const a = t * 0.043 + i * 2.399,
      r = 17 + 13 * (0.5 + 0.5 * Math.sin(i * 47));
    const q = new V(
      r * Math.cos(a),
      r * Math.sin(a) * 0.73,
      10 * Math.cos(i * 39),
    ).add(origin);
    const scale = 0.15 + 0.82 * (0.5 + 0.5 * Math.sin(i * 17)) ** 3;
    stones.addOne(q, i % 2 ? "light" : "rock", scale, a + t * 0.55);
    if (i % 7 === 0) lights.addOne(q, run.color, scale * 5, 0, 0.84);
  }
}
