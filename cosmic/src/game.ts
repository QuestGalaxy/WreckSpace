import { stat, equipped } from "./legacy";
import { FlightKit } from "./expedition";
import { guns, fireSound, Reactions } from "./combat";
import { Impact } from "./impact";
import { Voyage } from "./voyage";
import { Titans } from "./titans";
import { Powers } from "./powers";
import { fracture } from "./audio";
import { Vector3 as V, Quaternion, Euler } from "three";
import { Body, ore, strength, rng, M, Cell } from "./vox";
import { Hold, Ore } from "./economy";
import { build, centers } from "./world";
import { input, keys } from "./input";
import { Arcade, caves } from "./arcade";
import { note, hum, score } from "./audio";
export type Drop = {
  p: V;
  ore: Ore;
  taken: boolean;
  start?: V;
  progress: number;
  side: number;
};
export const clamp = (n: number, a: number, b: number) =>
  Math.min(b, Math.max(a, n));
export const names = ["CLOUDFALL", "HONEYCORE", "PRISM REEF", "SUNSET PORT"];
export class Game {
  space?: import("./universe").Universe;
  voyage = new Voyage();
  titans?: Titans;
  expedition() {
    this.titans = new Titans();
    this.titans.start(this);
    this.powers.next = 0;
    this.powers.tick(0, 0);
    return this;
  }
  pos = new V();
  prev = new V();
  safe = new V();
  yaw = 0;
  pitch = 0;
  bank = 0;
  speed = 0;
  kit = new FlightKit();
  model = 0;
  elapsed = 0;
  boost = 0;
  mag = 0;
  dash = 0;
  pull = 0;
  gun = 0;
  reactions = new Reactions();
  get heavy() {
    return this.gun === 1;
  }
  set heavy(b: boolean) {
    this.gun = b ? 1 : 0;
  }
  hp = 100;
  hurt = 0;
  dock = false;
  ring = false;
  charge = 0;
  held = 0;
  arcade = new Arcade();
  powers = new Powers();
  fractureTime = 0;
  impactFX = new Impact();
  contact = 0;
  focus = 0;
  echoes: { b: Body; at: V; delay: number }[] = [];
  activateMagnet() {
    if (this.mag) return;
    this.pull = 4 * this.kit.special;
    this.mag = 9;
    if (this.powers.active.has("vortex")) this.powers.vortex = 4;
    note(790, 230, 0.45);
  }
  firing = false;
  fireQueued = false;
  cameraX = 0;
  cameraY = 0;
  shots: {
    kind?: number;
    gun?: number;
    wing?: number;
    goal?: V;
    p: V;
    dir: V;
    life: number;
    wide: boolean;
    side: number;
    mega?: boolean;
  }[] = [];
  flashes: { p: V; life: number; big: boolean; m: M }[] = [];
  kick = 0;
  side = -1;
  turn = 0;
  tilt = 0;
  private liftSpeed = 0;
  hop() {
    if (!this.space || this.liftSpeed > 0.3) return;
    this.space.approach = undefined;
    this.liftSpeed = 9;
  }
  slip = 0;
  dodge = 0;
  vibration = false;
  evade(side: number) {
    if (this.dodge > 0) return;
    this.dodge = 1.3;
    this.slip = side * 15;
    note(330, 77, 0.29, 0.08, "triangle");
  }

  rumble = 0;
  bodies: Body[] = [];
  loaded = new Set<number>();
  drops: Drop[] = [];
  dust: { p: V; v: V; life: number; m: M; size: number; ricochet?: boolean }[] =
    [];
  hold = new Hold();
  random = rng();
  lost = 0;
  initial = 0;
  broken = 0;
  get zone() {
    if (this.titans) return Math.min(3, this.titans.stage + 1);
    return this.pos.z > -87
      ? 0
      : this.pos.z > -217
        ? 1
        : this.pos.z > -350
          ? 2
          : 3;
  }
  add = (p: V, ore: Ore) => {
    this.drops.push({
      p,
      ore,
      taken: false,
      progress: 0,
      side: p.x < this.pos.x ? -1 : 1,
    });
  };
  load() {
    if (this.space?.id || this.titans || this.voyage.outer) return;
    centers.forEach((z, i) => {
      if (!this.loaded.has(i) && Math.abs(z - this.pos.z) < 125) {
        this.loaded.add(i);
        const before = this.drops.length,
          bs = [...build(i, this.add), ...caves(i)];
        this.initial += this.drops.length - before;
        for (const b of bs) {
          b.zone = i;
          this.initial += b.cells.size;
          this.bodies.push(b);
        }
      }
    });
  }
  roll = 0;
  get rot() {
    return new Quaternion().setFromEuler(
      new Euler(this.pitch, this.yaw, this.roll, "YXZ"),
    );
  }
  get forward() {
    return new V(0, 0, -1).applyQuaternion(this.rot);
  }
  follow = 1;
  get offset() {
    return new V(0, 2.45, 10).applyQuaternion(this.rot);
  }
  ray(p: V, d: V, length: number) {
    let hit: ReturnType<Body["ray"]>;
    for (const b of this.bodies) {
      if (b.p.distanceToSquared(p) > (length + 45) ** 2) continue;
      const h = b.ray(p, d, length);
      if (h) {
        length = h.t;
        hit = h;
      }
    }
    return hit;
  }
  breakCells(b: Body, cells: Cell[]) {
    this.space?.break(this, b, cells);
    for (const c of cells) {
      const p = b.world(c),
        m = ore(c.m);
      if (m === "nova" && b.cache) {
        if (this.arcade.nova()) {
          this.pull = Math.max(10, this.pull);
          note(420, 1680, 0.66);
          this.flashes.push({ p: p.clone(), life: 0.7, m: "pink", big: true });
        } else note(850, 1250, 0.3);
      }
      if (m)
        this.add(
          p,
          m === "amber" &&
            this.powers.active.has("rare") &&
            this.random() < 0.14
            ? "nova"
            : m,
        );
      else this.lost++;
      if (this.dust.length < 300) {
        const r = this.random;
        this.dust.push({
          p,
          v: new V(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(10),
          life: 0.45 + r(),
          m: c.m,
          size: 0.07 + r() * 0.27,
        });
      }
    }
  }
  mine(origin: V, d: V, dt: number) {
    let h = this.titans ? undefined : this.ray(origin, d, 43);
    const target = this.space?.target;
    if (!h && target && this.space?.c.legacy.assist) {
      const aim = target.p.clone().sub(this.pos).normalize();
      if (aim.dot(d) > 0.986) h = this.ray(this.pos, aim, 40);
    }
    this.held += dt;
    this.charge -= dt;
    if (this.charge > 0) return;
    this.side *= -1;
    this.charge =
      (0.205 - 0.096 * Math.min(1, this.held / 1.1)) /
      (1 +
        (this.model === 0
          ? 0.12
          : this.model === 4
            ? 0.27
            : this.model === 9
              ? 0.35
              : 0) +
        this.arcade.levels[2] * 0.12 +
        (this.arcade.rapid > 0 ? 0.55 : 0));
    const start = new V(1.34 * this.side, 0.27, -0.26)
      .applyAxisAngle(new V(0, 0, 1), this.bank)
      .applyQuaternion(this.rot)
      .add(this.pos);
    const goal = this.titans
      ? this.titans.mark.clone()
      : h && h.point.clone().sub(start).dot(d) > 0
        ? h.point.clone().addScaledVector(d, 0.16)
        : origin.clone().addScaledVector(d, 43);
    const id = this.gun;
    if (id) this.charge *= guns[id].interval / 0.157;
    this.charge /=
      this.kit.rate * (1 + (this.space ? stat(this.space.c, 1) : 0));
    if (id === 2)
      for (const j of [-2, -1, 1, 2]) {
        const p = start.clone();
        this.shots.push({
          gun: id,
          p,
          dir: goal
            .clone()
            .sub(p)
            .normalize()
            .add(
              new V(j * 0.053, Math.sin(j * 4) * 0.062, 0).applyQuaternion(
                this.rot,
              ),
            )
            .normalize(),
          life: 1.12,
          wide: true,
          side: this.side,
        });
      }
    const mega =
      (this.space !== undefined &&
        ++this.space.od.shot % 5 === 0 &&
        (equipped(this.space.c, 0)?.rank ?? 0) >= 4) ||
      this.heavy ||
      id === 5 ||
      (++this.powers.volleys % 4 === 0 && this.powers.active.has("mega"));
    if (
      this.powers.active.has("triple") ||
      this.model === 9 ||
      this.kit.wingmen(this)
    ) {
      for (const sign of [-1, 1]) {
        const axis = new V(sign, 0, 0).applyQuaternion(this.rot);
        const p = start
          .clone()
          .addScaledVector(axis, this.kit.wingmen(this) ? 2.5 : 0.48);
        this.shots.push({
          p,
          dir: goal.clone().addScaledVector(axis, 2.6).sub(p).normalize(),
          life: 1.12,
          wide: true,
          side: sign,
        });
      }
    }
    this.shots.push({
      mega,
      gun: id,
      p: start,
      dir: goal.sub(start).normalize(),
      life: 1.12,
      wide: this.held > 0.12,
      side: this.side,
    });
    this.kick = 1;
    if (id) fireSound(id);
    else note(this.side === 1 ? 520 : 445, 86, 0.112, 0.078, "triangle");
    note(170, 47, 0.085, 0.062);
  }
  advanceShots(dt: number) {
    for (const f of this.flashes) f.life -= dt;
    this.flashes = this.flashes.filter((f) => f.life > 0);
    for (const shot of this.shots) {
      shot.life -= dt;
      const step = 42 * dt;
      const h = this.ray(shot.p, shot.dir, step);
      if (!h) {
        shot.p.addScaledVector(shot.dir, step);
        continue;
      }
      shot.life = 0;
      this.flashes.push({
        p: h.point,
        life: 0.23,
        m: ore(h.cell.m) || "ice",
        big: false,
      });
      if (h.body.fixed || this.space?.hit(this, h.body, h.cell)) continue;
      this.arcade.hit();
      const id = shot.gun ?? 0,
        extra = this.reactions.hit(id, h.point);
      if (id === 6) {
        this.powers.vortex = 1.55;
        this.pull = Math.max(1.55, this.pull);
      }
      const burst = this.impactFX.hit(this, h.point, shot.mega);
      this.impact(
        h,
        shot.wide,
        id === 5
          ? 5.3
          : extra
            ? 4.35
            : id === 6
              ? 3.15
              : burst
                ? shot.mega
                  ? 4.4
                  : 2.65
                : shot.mega
                  ? 3.75
                  : this.model === 7 && shot.wide
                    ? 2.8
                    : undefined,
      );
      if (
        (id === 3 || this.powers.active.has("chain") || this.model === 8) &&
        this.echoes.length < 4
      ) {
        for (const sign of [-1, 1])
          this.echoes.push({
            b: h.body,
            at: new V(h.cell.x + sign * 4, h.cell.y + sign, h.cell.z - 1),
            delay: sign === 1 ? 0.12 : 0.24,
          });
      }
    }
    this.shots = this.shots.filter((a) => a.life > 0);
  }
  impact(
    h: NonNullable<ReturnType<Body["ray"]>>,
    wide: boolean,
    radius?: number,
  ) {
    const b = h.body;
    if (this.flashes.length < 5)
      fracture(
        false,
        h.point.clone().sub(this.pos).applyQuaternion(this.rot.invert()),
      );
    this.breakCells(
      b,
      b.dig(
        h.cell,
        (radius ?? (wide ? (strength(h.cell.m) > 0.2 ? 1.8 : 2.35) : 0.01)) *
          (1 +
            (this.space ? stat(this.space.c, 0) : 0) +
            (this.space?.c.modules[5] ?? 0) * 0.1),
      ),
    );
    const { pieces, dust } = b.split(
      Math.max(0, 48 - this.bodies.filter((p) => p.spin !== 0).length),
    );
    this.breakCells(b, dust);
    this.bodies.push(...pieces);
    if (
      !radius &&
      wide &&
      (h.cell.m === "nova" || pieces.some((p) => p.cells.size > 140)) &&
      this.echoes.length < 4
    ) {
      for (const [j, p] of [b, ...pieces].slice(0, 3).entries()) {
        const near = h.point
          .clone()
          .sub(p.p)
          .applyQuaternion(p.q.clone().invert())
          .divideScalar(p.s);
        this.echoes.push({ b: p, at: near, delay: 0.14 + j * 0.115 });
      }
    }
    this.rumble = Math.max(this.rumble, 0.055);
    note(ore(h.cell.m) ? 990 : 230, 54, 0.15, 0.08, "triangle");
    if (pieces.some((p) => p.cells.size > 140)) {
      for (let j = 0; j < 245 && this.dust.length < 410; j++) {
        const r = this.random;
        this.dust.push({
          p: h.point
            .clone()
            .add(new V((r() - 0.5) * 4, (r() - 0.5) * 1.6, (r() - 0.5) * 2)),
          v:
            j < 22
              ? new V(
                  (j % 2 ? 1 : -1) * (0.21 + r() * 0.52),
                  r() * 0.68 - 0.23,
                  0.84 + r() * 0.3,
                )
                  .applyQuaternion(this.rot)
                  .multiplyScalar(23 + r() * 19)
              : new V(r() - 0.5, r() - 0.42, r() - 0.24)
                  .normalize()
                  .multiplyScalar(3 + 15 * r()),
          life: 1.4 + r() * 1.65,
          m:
            j % 4 === 0
              ? "deep"
              : j % 4 === 1
                ? "rock"
                : j % 7
                  ? "amber"
                  : "orange",
          ricochet: j >= 22 && j < 56 && j % 4 === 0,
          size:
            j < 22
              ? 0.27 + r() * 0.57
              : 0.085 + r() ** 2 * (j % 4 < 2 ? 0.84 : 0.43),
        });
      }
      this.broken++;
      this.fractureTime = 1.85;
      fracture(
        true,
        h.point.clone().sub(this.pos).applyQuaternion(this.rot.invert()),
      );
      this.flashes.push({ p: h.point, life: 0.7, m: "amber", big: true });
      this.arcade.slow = 0.78;
      this.arcade.bonus += 120;
      this.arcade.notify("Big break +120");
      if (this.vibration) navigator.vibrate?.([20, 35, 30]);
      note(74, 28, 1, 0.24);

      this.rumble = 0.18;
      note(130, 22, 1.3, 0.23, "sawtooth");
    }
  }
  wing(side: number) {
    return new V(side * 2.19, 0.05, 0.64)
      .applyAxisAngle(new V(0, 0, 1), this.bank)
      .applyQuaternion(this.rot)
      .add(this.pos);
  }
  collect(dt: number) {
    let flying = 0;
    for (const a of this.drops) {
      if (a.taken) continue;
      if (
        !a.start &&
        this.hold.items.length + flying < this.hold.limit &&
        flying < 32 &&
        a.p.distanceToSquared(this.pos) <
          (this.powers.vortex
            ? 70
            : (this.space?.pickup ?? 1) *
              (this.model === 2 ? 1.2 : this.model === 5 ? 1.5 : 1) *
              (this.powers.active.has("gravity") ? 1.6 : 1) *
              (this.pull > 0
                ? 42 + this.arcade.levels[1] * 7
                : 21 + this.arcade.levels[1] * 2)) **
            2
      ) {
        a.start = a.p.clone();
        a.side =
          a.p
            .clone()
            .sub(this.pos)
            .dot(new V(1, 0, 0).applyQuaternion(this.rot)) < 0
            ? -1
            : 1;
      }
      if (!a.start) continue;
      flying++;
      a.progress = Math.min(
        1,
        a.progress +
          dt *
            (this.pull > 0 ? 0.93 : 0.69) *
            (1 + 0.29 * Math.sin(a.start.z * 7 + a.start.x * 3)),
      );
      const t = a.progress;
      a.p.lerpVectors(a.start, this.wing(a.side), t * t);
      a.p.y += Math.sin(t * Math.PI) * 2.6;
      if (this.powers.vortex) {
        const w = Math.sin(t * Math.PI),
          r = 2.8 * w;
        a.p.lerp(this.pos.clone().addScaledVector(this.forward, 8), w);
        a.p.add(
          new V(
            r * Math.cos(t * 10 + a.start.x),
            r * Math.sin(t * 10 + a.start.x),
            0,
          ).applyQuaternion(this.rot),
        );
      }
      if (t >= 1) {
        if (this.hold.take(a)) {
          if (a.ore === "nova") {
            this.arcade.notify("Nova core +180");
            note(1230, 1910, 0.7);
          }
          if (this.vibration && this.hold.items.length % 6 === 0)
            navigator.vibrate?.(9);
          note(
            620 * 2 ** ((this.hold.items.length % 9) / 12),
            1500,
            0.22,
            0.026,
          );
          flying--;
        } else {
          a.start = undefined;
          a.progress = 0;
        }
      }
    }
    this.drops = this.drops.filter((a) => !a.taken);
  }
  rescue() {
    if (this.voyage.free) {
      this.voyage.jump(this, this.voyage.sector);
      return;
    }
    if (this.titans) {
      this.pos.set(0, 0, 0);
      this.prev.copy(this.pos);
      return;
    }
    this.pos.set(0, 0, centers[this.zone] + (this.zone === 0 ? 42 : 28));
    this.prev.copy(this.pos);
    this.safe.copy(this.pos);
    this.cameraX =
      this.cameraY =
      this.turn =
      this.tilt =
      this.slip =
      this.yaw =
      this.pitch =
      this.bank =
      this.speed =
        0;
    this.shots = [];
  }
  step(dt: number, sense: number, vibe: boolean) {
    this.elapsed += dt;
    this.reactions.tick(dt);
    this.powers.tick(this.elapsed, dt);
    this.contact = Math.max(0, this.contact - dt);
    this.focus += (Number(this.firing) - this.focus) * (1 - Math.exp(-8 * dt));
    this.fractureTime = Math.max(0, this.fractureTime - dt);
    for (const e of this.echoes) e.delay -= dt;
    const idx = this.echoes.findIndex((e) => e.delay <= 0);
    if (idx >= 0) {
      const { b, at } = this.echoes.splice(idx, 1)[0];
      let distance = 18,
        target: Cell | undefined;
      for (const c of b.cells.values()) {
        const d = (c.x - at.x) ** 2 + (c.y - at.y) ** 2 + (c.z - at.z) ** 2;
        if (d < distance) {
          distance = d;
          target = c;
        }
      }
      if (target && !b.fixed) {
        const point = b.world(target);
        this.flashes.push({ p: point, m: "orange", life: 0.23, big: false });
        this.impact({ body: b, point, cell: target, t: 0 }, true, 1.85);
      }
    }
    this.vibration = vibe;
    this.kick *= 0.68;
    this.dodge = Math.max(0, this.dodge - dt);
    this.arcade.slow = Math.max(0, this.arcade.slow - dt);
    const power = this.arcade.tick(dt, this.pos);
    if (power !== undefined) {
      note(440, 1280, 0.43);
      if (power === 0) {
        this.arcade.rapid = 9;
        this.arcade.notify("Rapid fire • 9s");
      }
      if (power === 1) {
        this.pull = 7;
        this.arcade.notify("Magnet • 7s");
      }
      if (power === 2) {
        this.hp = Math.min(100, this.hp + 25);
        this.arcade.bonus += 60;
        this.arcade.notify("Shield +25 • ⬡ +60");
      }
    }
    score(
      this.space?.sector ?? (this.voyage.free ? this.voyage.sector : this.zone),
      !!this.space?.enemy,
    );

    this.load();
    this.prev.copy(this.pos);
    for (const k of ["boost", "mag", "dash", "pull", "hurt", "rumble"] as const)
      this[k] = Math.max(0, this[k] - dt);
    const advanced = !!this.space && input.advanced,
      lateral = Number(keys.has("KeyD")) - Number(keys.has("KeyA")),
      drive = Number(keys.has("KeyW")) - Number(keys.has("KeyS")),
      x = input.x + (advanced ? 0 : input.padX + lateral),
      y = input.y + (advanced ? 0 : input.padY - drive);
    if (advanced)
      this.roll +=
        (Number(keys.has("KeyQ")) - Number(keys.has("KeyE"))) * dt * 1.8;
    else this.roll = 0;
    input.dx += input.lookX * dt * 1.8;
    input.dy += input.lookY * dt * 1.45;
    const trigger =
      input.fire || !!input.padFire || (!advanced && keys.has("Space"));
    if (this.titans) {
      this.flashes = this.flashes.filter((a) => (a.life -= dt) > 0);
      this.titans.step(this, dt, x, y, sense);
      this.moveDust(dt * (this.arcade.slow > 0 ? 0.4 : 1));
      this.collect(dt);
      return;
    }
    if (
      Math.abs(x) + Math.abs(y) + Math.abs(input.dx) + Math.abs(input.dy) >
      0.1
    )
      this.voyage.auto = this.voyage.lock = false;
    if (this.space?.approach) {
      const u = this.space,
        b = this.space.approach;
      if (
        b !== u.target ||
        trigger ||
        this.fireQueued ||
        this.dash ||
        lateral ||
        drive ||
        input.padX ||
        input.padY ||
        keys.has("Space") ||
        keys.has("ControlLeft") ||
        Math.abs(x) + Math.abs(y) + Math.abs(input.dx) + Math.abs(input.dy) >
          0.002
      )
        u.approach = undefined;
      else if (
        b.p.distanceTo(this.pos) < Math.max(6, b.s * 13) ||
        this.ray(this.pos, this.forward, 5)
      ) {
        u.od.throttle = 0;
        u.approach = undefined;
      } else u.focus(this, b);
    }
    this.voyage.steer(this, dt);
    const precision =
      (input.aim || input.padAim ? 0.32 : trigger ? 0.46 : 1) *
      this.kit.thrust *
      (1 + (this.space?.c.modules[0] ?? 0) * 0.045);
    const manual = (a: number) =>
      Math.sign(a) * Math.pow(clamp((Math.abs(a) - 0.06) / 0.94, 0, 1), 1.34);
    this.turn += (manual(x) * precision - this.turn) * 0.32;
    this.tilt += (manual(y) * precision - this.tilt) * 0.32;
    const dx = (this.turn * dt * 1.46 + input.dx * 0.98 * precision) * sense,
      dy = (this.tilt * dt + input.dy * 0.85 * precision) * sense;
    this.yaw -= dx * Math.cos(this.roll) + dy * Math.sin(this.roll);
    this.pitch = clamp(
      this.pitch - dy * Math.cos(this.roll) + dx * Math.sin(this.roll),
      -1.24,
      1.24,
    );
    this.cameraX += (this.turn - this.cameraX) * 0.16;
    this.cameraY += (this.tilt - this.cameraY) * 0.16;
    this.bank += (-this.turn * 0.62 - this.slip * 0.035 - this.bank) * dt * 9;
    input.dx = input.dy = 0;
    const d = this.forward,
      firing = this.fireQueued || trigger,
      near = this.ray(this.pos, d, 9);
    const speed =
      this.space &&
      !this.dash &&
      (this.space.od.throttle === 0 || (near && near.t < 3.8))
        ? 0
        : this.voyage.free && !this.dash && !firing
          ? this.voyage.cruise === 3
            ? -4
            : this.voyage.cruise === 0
              ? 0
              : this.voyage.cruise === 2
                ? 8.4
                : this.pos.z < -397
                  ? 2.7
                  : 3.7
          : this.zone === 3 && this.pos.z < -397
            ? 1.9
            : this.dash > 0
              ? 11
              : firing
                ? !this.voyage.free && !near
                  ? 1.75
                  : !this.voyage.free &&
                      this.broken &&
                      this.zone === 1 &&
                      this.fractureTime <= 0
                    ? 0.82
                    : 0
                : near && !near.body.fixed
                  ? 0.48
                  : 2.13 + Math.hypot(x, y) * 1.6;
    this.speed +=
      ((advanced && (drive || input.padY) && !this.dash
        ? drive - input.padY < 0
          ? 0
          : near && near.t < 3.8
            ? 0
            : 6 * Math.min(1, drive - input.padY)
        : speed) *
        (this.space?.od.throttle === 2 && !this.dash && !firing ? 2.15 : 1) *
        (1 + (this.space?.c.modules[1] ?? 0) * 0.085) -
        this.speed) *
      dt *
      5;
    hum(this.speed);
    const next = this.pos
      .clone()
      .addScaledVector(d, this.speed * dt)
      .addScaledVector(
        new V(1, 0, 0).applyQuaternion(this.rot),
        this.slip * dt * this.kit.thrust,
      );
    // Apply the hop before the normal collision sweep, even when hovering.
    if (this.liftSpeed > 0) {
      next.y += this.liftSpeed * dt;
      this.liftSpeed = Math.max(0, this.liftSpeed - 30 * dt);
    }
    if (advanced)
      next.addScaledVector(
        new V(
          lateral + input.padX,
          Number(keys.has("Space")) - Number(keys.has("ControlLeft")),
          0,
        ).applyQuaternion(this.rot),
        dt * 4.6,
      );
    if (this.voyage.free)
      next.y +=
        dt *
        5 *
        (this.voyage.lift +
          Number(keys.has("ArrowUp")) -
          Number(keys.has("ArrowDown")));
    this.slip *= 0.92;
    // Sweep the leading edge as well as the centre of the ship.
    const across = new V(1, 0, 0)
      .applyAxisAngle(new V(0, 0, 1), this.bank)
      .applyQuaternion(this.rot);
    if (this.dash && this.powers.active.has("meteor")) {
      for (const x of [0, -1.8, 1.8, -0.92, 0.92]) {
        const h = this.ray(next.clone().addScaledVector(across, x), d, 1.45);
        if (h && !h.body.fixed) {
          this.flashes.push({
            p: h.point,
            m: "orange",
            life: 0.23,
            big: false,
          });
          this.impact(h, true, 3.6);
        }
      }
    }
    const travel = next.clone().sub(this.pos);
    const sweep =
      this.voyage.free && travel.lengthSq() > 1e-8 ? travel.normalize() : d;
    const blocked =
      this.ray(next, sweep, 0.54) ||
      [-1.8, -0.92, 0.92, 1.8].some((x) =>
        this.ray(next.clone().addScaledVector(across, x), sweep, 0.35),
      );
    if (blocked && this.voyage.auto) {
      this.voyage.auto = false;
      this.voyage.cruise = 0;
      this.speed = this.dash = 0;
      this.arcade.notify("Auto paused • Clear the path");
    } else if (
      blocked &&
      this.space &&
      (!this.space.hazard || (!this.dash && Math.abs(this.speed) < 4))
    ) {
      // A wing brushing a vein while coasting should never drain the shield.
      this.speed = this.dash = 0;
    } else if (blocked) {
      if (!this.hurt) {
        const impactDamage =
          (this.model === 6 ? 10 : 20) *
          this.kit.armor *
          (1 - (this.space?.c.modules[3] ?? 0) * 0.1);
        this.hp -=
          impactDamage * (1 - (this.space ? stat(this.space.c, 3) : 0));
        this.hurt = 1.35;
        note(155, 34, 0.42, 0.13, "triangle");
        if (vibe) navigator.vibrate?.(28);
        this.arcade.notify("Shield −" + Math.round(impactDamage));
        if (this.hp <= 0 && this.space) this.space.loss(this);
        else if (this.hp <= 0) {
          this.hp = 100;
          this.pos.copy(this.safe);
          this.prev.copy(this.safe);
          this.hurt = 2.8;
          this.arcade.notify("Shield restored · Cargo and position saved", 2.6);
        } else if (!this.space) this.pos.copy(this.safe);
      }
      this.speed = 0;
      this.dash = 0;
    } else {
      if (!near) this.safe.copy(this.pos);
      this.pos.copy(next);
    }
    if (
      !this.space?.id &&
      !this.ring &&
      Math.abs(this.pos.z + 42) < 0.3 &&
      Math.hypot(this.pos.x, this.pos.y) < 5.6
    ) {
      this.ring = true;
      this.dash = 2;
      note(140, 1040, 0.7);
    }
    if (
      !this.space?.id &&
      Math.abs(this.pos.z + 425) < 2 &&
      Math.abs(this.pos.x) < 4.8 &&
      this.pos.y > -1.4 &&
      this.pos.y < 4.5
    ) {
      this.dock = true;
      note(460, 920, 0.8);
    }
    const worldDt = dt * (this.arcade.slow > 0 ? 0.36 : 1);
    for (const b of this.bodies)
      if (b.spin) {
        b.p
          .addScaledVector(b.v, worldDt)
          .add(b.pivot.clone().applyQuaternion(b.q));
        b.q.multiply(
          new Quaternion().setFromAxisAngle(
            new V(0.12, -0.77, -0.63).normalize(),
            b.spin * worldDt * (this.fractureTime > 1.25 ? 6.8 : 2.85),
          ),
        );
        b.p.sub(b.pivot.clone().applyQuaternion(b.q));
        b.v.multiplyScalar(1 - 0.35 * worldDt);
        b.spin *= 1 - 0.49 * worldDt;
      }
    for (const b of this.bodies) {
      // Missed caches rise out of the chase camera's path in the ship wake.
      if (
        b.cache &&
        b.p.y < 9 &&
        this.pos.z < b.p.z + 3 &&
        this.pos.z > b.p.z - 15
      )
        b.p.y += dt * 3.6;
    }
    const offset = this.offset;
    const obstruction = this.ray(
      this.pos,
      offset.clone().normalize(),
      offset.length(),
    );
    this.follow = Math.min(
      obstruction
        ? Math.max(0.12, (obstruction.t - 0.24) / offset.length())
        : 1,
      this.follow + dt * 2,
    );
    this.fireQueued = false;
    this.firing = firing;
    this.advanceShots(dt);
    if (firing)
      this.mine(
        this.space?.c.legacy.cockpit
          ? this.pos
          : this.pos.clone().addScaledVector(offset, this.follow),
        d,
        dt,
      );
    else {
      this.charge = this.held = 0;
    }
    this.moveDust(worldDt);
    this.collect(dt);
  }
  moveDust(worldDt: number) {
    for (const a of this.dust) {
      if (a.ricochet && a.v.lengthSq() > 9) {
        const hit = this.ray(
          a.p,
          a.v.clone().normalize(),
          worldDt * a.v.length(),
        );
        if (hit) {
          a.ricochet = false;
          a.v.multiplyScalar(-0.57);
          a.v.y += 1.2;
          this.flashes.push({
            p: hit.point,
            m: "amber",
            big: false,
            life: 0.19,
          });
          if (
            !hit.body.fixed &&
            this.powers.active.has("chain") &&
            this.echoes.length < 4
          )
            this.echoes.push({
              b: hit.body,
              at: new V(hit.cell.x, hit.cell.y, hit.cell.z),
              delay: 0.07,
            });
        }
      }
      a.p.addScaledVector(a.v, worldDt);
      a.v.multiplyScalar(Math.exp(-0.72 * worldDt));
      a.v.y -= worldDt * 2.6;
      a.life -= worldDt;
    }
    let kept = 0;
    for (const a of this.dust) if (a.life > 0) this.dust[kept++] = a;
    this.dust.length = kept;
  }
}
