import { build } from "./world";
import { draft, traits } from "./expedition";
import { guns, volley, arrives, Wing, types } from "./combat";
import { Course } from "./course";
import { Patrol, convoyTarget, convoyShields } from "./patrol";
import { Fragments, titan, poseTitan } from "./rift";
import { Euler as rotation, Vector3 as V } from "three";
import { type Game, clamp } from "./game";
import { input, keys, clear, el } from "./input";
import { type View, biome, zone, ember } from "./render";
import { Body, fighter, type M } from "./vox";
import { note, fracture, hum } from "./audio";
import { terrain } from "./massif";
import { systems } from "./voyage";
import {
  radio,
  chapters,
  guardian,
  abilities,
  actions,
  unlock,
  routes,
  complete,
  type StorySave,
} from "./chapters";
import "./story.css";

const controls: Record<string, string> = {
  fire: "Hold fire",
  boost: "Tap double arrow",
  mag: "Tap the bolt",
};
const bonuses = [
  "Triple shot",
  "Shield",
  "Time warp",
  "Mega cube",
  "Echo",
  "Meteor drive",
  "Overdrive",
];
const bonusText = [
  "Two extra cubes per shot.",
  "Block the first two hits.",
  "Slow enemy attacks by 30%.",
  "Every fourth shot hits three times harder.",
  "Every fifth hit deals two extra damage.",
  "Boost to deal three damage.",
  "Fire 40% faster.",
];
const hazards = [
  "Wing wave",
  "Rockfall",
  "Prism cross",
  "Lava column",
  "Ice wave",
  "Root trap",
  "Ghost trail",
  "Ion wall",
  "Magnetic field",
  "Dismantling ring",
];
const title = (n: number) => String(n + 1).padStart(2, "0");
const dialog = () => el("novel") as HTMLDialogElement;
export function selectChapter(s: StorySave, launch: (i: number) => void) {
  const box = dialog();
  let i = s.selected;
  let long = s.long ?? 2;
  function display() {
    const [sector, name, boss, , , , , color] = chapters[i];
    const list = unlock.flatMap((level, j) => (level <= s.cleared ? [j] : []));
    box.innerHTML = `<div class="book"><header><small>LAST SIGNAL　 /　 ${s.cleared} / 10</small><button id="duration" aria-pressed="${!!(long & (1 << i))}">${long & (1 << i) ? "✦ Adventure · ~4 min" : "Short route · Switch ↻"}</button><button id="closeBook" aria-label="Close">×</button></header>
 <section class="spread"><div class="chapters">${chapters.map(([z, n], j) => `<button data-ch="${j}" aria-pressed="${i === j}" ${j > s.cleared ? "disabled" : ""}><b>${j < s.cleared ? "✓" : title(j)}</b><span>${n}<small>${systems[z][0]}</small></span></button>`).join("")}</div>
 <article data-color="${color}"><small>${title(i)}　·　${systems[sector][0]}</small><h1>${name}</h1><p>${i === s.cleared && s.steps[i] === 3 ? "Gates open. Choose a power and face " + boss + "." : long & (1 << i) ? "Guard the convoy, collect crates and open three gates to face " + boss + "." : "Break rocks, defeat pirates and activate signals. Open three gates to face " + boss + "."}</p><strong>◆　${i < s.cleared ? "Replay" : (s.nodes?.[i] ?? s.steps[i] * 3) + "/9 targets · Win +" + (300 + i * 100) + " credits"}</strong><div class="rack">${s.pair
   .slice(0, list.length > 1 ? 2 : 1)
   .map(
     (n, k) =>
       `<button data-slot="${k}" ${list.length < 2 ? "disabled" : ""}>◇ ${abilities[n]} ${list.length > 1 ? "↻" : ""}</button>`,
   )
   .join("")}</div>
 <button class="sun" id="begin">${i < s.cleared ? "Replay" : s.steps[i] === 3 ? "Resume battle" : s.nodes?.[i] || s.patrolCounts?.[i] || s.steps[i] ? "Resume" : "Start mission"}　▶</button></article></section></div>`;
    box.onclick = (e) => {
      const b = (e.target as Element).closest("button");
      if (!b) return;
      if (b.id === "closeBook") box.close();
      if (b.id === "duration") {
        long ^= 1 << i;
        display();
        el("duration").focus();
        return;
      }
      if (b.id === "begin") {
        s.long = long;
        if (i < s.cleared && s.legs) {
          s.legs[i] = 0;
          if (s.patrolCounts) s.patrolCounts[i] = 0;
        }
        box.close();
        launch(i);
        return;
      }
      if (b.dataset.ch !== undefined) {
        i = +b.dataset.ch;
        display();
        box.querySelector<HTMLElement>('[data-ch="' + i + '"]')?.focus();
      }
      if (b.dataset.slot !== undefined) {
        const k = +b.dataset.slot;
        s.pair[k] = list[(list.indexOf(s.pair[k]) + 1) % list.length];
        display();
        box.querySelector<HTMLElement>('[data-slot="' + k + '"]')?.focus();
      }
    };
  }
  display();
  box.showModal();
}
type Mode =
  | "intro"
  | "mission"
  | "choose"
  | "reveal"
  | "fight"
  | "break"
  | "end"
  | "lost";
export class Story {
  logRun?: (points: number) => number;
  points = 0;
  patrolScore = 0;
  get fleetShields() {
    return convoyShields(this.s.legs?.[this.i] === 3, this.patrolScore);
  }
  daily = 0;
  runTime = 0;
  port?: Body;
  course?: Course;
  get flying() {
    return this.mode === "mission" && !this.patrol ? this.course : undefined;
  }
  wing = new Wing();
  get gun() {
    const id = this.s.gun ?? Number(!!this.s.heavy);
    return guns[id] ? id : 0;
  }
  get heavy() {
    return this.gun === 1;
  }
  survivor = fighter();
  patrol?: Patrol;
  demo = false;
  debris = new Fragments();
  cross = 0;
  slow = 0;
  lastCut = 0;
  mode: Mode = "intro";
  age = 0;
  clock = 0;
  stage = 0;
  phase = 0;
  life = 0;
  gate = 0;
  energy = 100;
  slot = 0;
  freeze = 0;
  rapid = 0;
  shield = 0;
  warning = 0;
  attack = 0;
  hazard = new V();
  style = 0;
  focus = new V();
  parts: Body[] = [];
  ally = new Body();

  volleys = 0;
  perk = -1;
  help = false;
  route = false;
  reward = 0;
  dashed = false;
  special = false;
  audioStage = 0;
  done = false;
  get chapter() {
    return chapters[this.i];
  }
  get color() {
    return this.chapter[7];
  }
  get boss() {
    return ["fight", "reveal", "break"].includes(this.mode);
  }
  get max() {
    if (this.i === 1) return [53, 61, 75][this.phase];
    return 21 + this.i * 3 + this.phase * 5;
  }
  get action() {
    return this.mode === "mission"
      ? this.route
        ? "mag"
        : (this.flying?.objective.action ??
          this.chapter[5].split(",")[this.stage])
      : this.gate
        ? actions[this.i].split(",")[this.phase - 1]
        : "fire";
  }
  constructor(
    public i: number,
    public s: StorySave,
    private save: (credits: number, xp: number) => void,
    private next: (n: number) => void,
  ) {}
  start(g: Game) {
    this.set("intro");
    this.stage = this.i < this.s.cleared ? 0 : this.s.steps[this.i];
    this.help = !!(this.s.allies & (1 << this.i));
    this.s.legs ??= Array(10).fill(0);
    this.s.nodes ??= this.s.steps.map((n) => n * 3);
    this.s.patrolCounts ??= Array(10).fill(0);
    this.s.selected = this.i;
    this.s.times ??= [];
    this.s.patrolScores ??= [];
    this.s.streaks ??= [];
    if (this.i < this.s.cleared) {
      this.s.patrolScores[this.i] = this.s.streaks[this.i] = 0;
    }
    this.patrolScore = this.s.patrolScores[this.i] ?? 0;
    this.runTime = this.i < this.s.cleared ? 0 : (this.s.times[this.i] ?? 0);
    g.gun = this.gun;
    const builds = (this.s.builds ??= []);
    this.s.offers ??= [];
    if (this.i < this.s.cleared) {
      builds[this.i] = [];
      this.s.offers[this.i] = [];
    }
    g.kit.picks = builds[this.i] ??= [];

    el("weapon").onclick = () => {
      g.gun = this.s.gun = (this.gun + 1) % guns.length;
      this.s.heavy = this.heavy;
      this.save(0, 0);
      this.course?.say(guns[this.gun].hint);
      note(320, 790, 0.18);
    };

    this.save(0, 0);
    g.arcade.gates = [];
    g.powers.next = Infinity;
    document.body.classList.add("saga");
    el("fiction").hidden = false;
    el("skipScene").onclick = () => this.skip(g);
    el("skill").onclick = () => (this.special = true);
    el("swap").onclick = () => (this.slot = 1 - this.slot);
    el("detour").onclick = () => {
      if (this.course?.wait) return;
      this.route = !this.route;
      g.pull = g.mag = 0;
      if (this.course) this.course.warning = this.course.attack = 0;
      g.shots = [];
      g.firing = false;

      this.age = 0;
    };
    el("guide").onclick = () => this.align(g);
    if (this.stage === 3) {
      this.perk = this.s.perks[this.i];
      if (this.perk < 0) this.choose();
      else this.arena(g, true);
      return;
    }
    const z = this.stage === 0 ? 3 : this.chapter[0];
    g.voyage.jump(g, z);
    if (
      this.stage > 0 ||
      (this.i === this.s.cleared &&
        (this.s.nodes![this.i] > 0 ||
          this.s.patrolCounts![this.i] > 0 ||
          this.help))
    )
      this.mission(g);
  }
  set(mode: Mode) {
    this.mode = mode;
    el("fiction").dataset.mode = mode;
    this.age = 0;
    clear();
    document.body.classList.toggle(
      "film",
      ["intro", "reveal", "break"].includes(mode),
    );
    document.body.classList.toggle("duel", this.boss);
  }
  skip(g: Game) {
    if (this.mode === "intro") this.mission(g);
    else if (this.mode === "reveal") this.set("fight");
    else if (this.mode === "break") this.finish();
  }
  mission(g: Game) {
    this.set("mission");
    g.voyage.jump(g, this.chapter[0]);
    g.drops = [];
    g.bodies = [];
    g.voyage.warp = 0;
    const node =
      this.i < this.s.cleared
        ? 0
        : Math.max(3 * this.stage, this.s.nodes![this.i]);
    g.pos.z -= node * 60;
    g.prev.copy(g.pos);
    this.course = new Course(this.i, node, this.color, g);
    if (node % 3 === 1) this.course.burst = 9;
    this.beginLeg(g);
  }
  beginLeg(g: Game) {
    if (this.stage < 3 && g.kit.picks.length < this.stage) {
      const d = dialog();
      const offers = this.s.offers!;
      if (!offers[this.i]?.length) offers[this.i] = draft(g.kit.picks);
      this.save(0, 0);
      clear();
      d.innerHTML = `<div class="decision"><small>GATE ${g.kit.picks.length + 1}　/　${this.chapter[1]}</small><h1>Upgrade your run</h1><p>${g.kit.picks.length ? "Active · " + g.kit.picks.map((i) => traits[i][0]).join(" + ") : "Pick one · Lasts through the boss fight"}</p><div class="perks mods22">${offers[this.i].map((i) => `<button data-mod="${i}"><b>${traits[i][2]}</b>${traits[i][0]}<span>${traits[i][1]}</span></button>`).join("")}</div></div>`;
      d.oncancel = (e) => e.preventDefault();
      d.onclick = (e) => {
        const b = (e.target as Element).closest<HTMLElement>("[data-mod]");
        if (!b) return;
        const id = Number(b.dataset.mod);
        if (!offers[this.i].includes(id)) return;
        g.kit.picks.push(id);
        offers[this.i] = [];
        this.save(0, 0);
        d.close();
        note(430, 1190, 0.36);
        this.beginLeg(g);
      };
      d.showModal();
      return;
    }
    const legs = (this.s.legs ??= Array(10).fill(0));
    if (
      (this.s.long ?? 0) & (1 << this.i) &&
      this.stage < 3 &&
      legs[this.i] <= this.stage
    ) {
      g.speed = 0;
      this.patrol = new Patrol(this.i, this.stage, this.color, g);
      this.patrol.count = Math.min(
        this.patrol.goal - 1,
        this.s.patrolCounts![this.i],
      );
      this.patrol.combo = this.s.streaks![this.i] ?? 0;
      this.patrol.reset(g);
      this.age = 0;
      g.hp = 100;
      g.shots = [];
    }
  }
  align(g: Game) {
    if (this.mode !== "mission") return;
    if (this.patrol) {
      this.patrol.assist = !this.patrol.assist;
      return;
    }
    g.pos.x = g.pos.y = 0;
    g.prev.copy(g.pos);
  }
  advance(g: Game, c: Course) {
    const next = c.node + 1;
    this.stage = Math.floor(next / 3);
    const fresh = this.i === this.s.cleared && next > this.s.nodes![this.i];
    if (fresh) {
      this.s.times![this.i] = this.runTime;
      this.s.steps[this.i] = this.stage;
      this.s.nodes![this.i] = next;
      this.s.patrolCounts![this.i] = 0;
    }
    const amount = g.hold.sell() + c.skyway.bonus + c.skyway.skim;
    this.save(fresh ? amount : 0, 0);
    this.age = 0;
    if (next === 9) {
      this.choose();
      return;
    }
    c.node = next;
    c.spawn(g);
    if (next % 3 === 1) c.burst = 9;
    if (next % 3 === 2) g.hp = Math.min(100, g.hp + 18);
    c.say(
      (fresh ? "+" + amount + " credits · " : "") +
        (next % 3 === 1
          ? "9s rapid fire"
          : next % 3 === 2
            ? "Shield " + Math.round(g.hp) + "/100"
            : "Gate open · Saved"),
    );
    if (next % 3 === 0) this.beginLeg(g);
  }
  choose() {
    this.set("choose");
    const d = dialog();
    d.innerHTML = `<div class="decision"><small>${(this.help ? "CREW RESCUED · +1 SHIELD" : "SIGNAL FOUND") + (this.fleetShields ? " · CONVOY +" + this.fleetShields + " SHIELD" : "")}</small><h1>${this.chapter[2]} · Choose power</h1><p>Survive three phases. Dodge red zones and tap the yellow control to break each seal.</p><div class="perks">${[
      0, 1, 2,
    ]
      .map((k) => {
        const n = (this.i * 2 + k) % 7;
        return `<button data-perk="${n}"><b>${["✦", "⬡", "◷", "◆", "✧", "➤", "ϟ"][n]}</b>${bonuses[n]}<span>${bonusText[n]}</span></button>`;
      })
      .join("")}</div></div>`;
    d.oncancel = (e) => e.preventDefault();
    d.onclick = (e) => {
      const b = (e.target as Element).closest<HTMLElement>("[data-perk]");
      if (!b) return;
      this.perk = Number(b.dataset.perk);
      this.s.perks[this.i] = this.perk;
      this.save(0, 0);
      d.close();
      this.ready = true;
    };
    d.showModal();
  }
  ready = false;
  arena(g: Game, retry = false) {
    this.set(retry ? "fight" : "reveal");
    this.clock =
      this.phase =
      this.gate =
      this.warning =
      this.freeze =
      this.rapid =
      this.attack =
      this.volleys =
        0;
    this.shield =
      this.fleetShields + (this.perk === 1 ? 2 : 0) + Number(this.help);
    this.life = this.max;
    this.energy = 100;
    this.special = false;
    g.pos.set(0, 0, 0);
    g.prev.copy(g.pos);
    g.hp = 100;
    g.shots = [];
    g.dust = [];
    g.flashes = [];
    g.drops = [];
    g.fireQueued = g.firing = false;
    g.hurt =
      g.mag =
      g.boost =
      g.dash =
      g.pull =
      g.speed =
      g.charge =
      g.bank =
      g.yaw =
      g.pitch =
      g.turn =
      g.tilt =
      g.rumble =
      g.kick =
      g.focus =
        0;
    g.follow = 1;
    this.cross = this.slow = this.lastCut = 0;
    this.wing = new Wing();
    g.kit.cloak = g.kit.roll = 0;
    g.reactions.cold = g.reactions.field = 0;
    this.debris = new Fragments();
    this.parts = this.i === 1 ? titan() : guardian(this.i);
    if (this.i !== 1) for (const part of this.parts) part.s *= 1.21;
    const land = terrain([0, 0, 1, 2, 1, 0, 2, 1, 2, 2][this.i]);
    if (this.i === 1) {
      // Keep the arena clear of the foreground islands during the duel.
      for (const [i, island] of land.entries()) {
        if (i < 4) {
          island.p.x *= 1.52;
          island.p.y *= 1.3;
        } else if (i < 18) island.p.z -= 13;
        else island.p.x -= 6;
      }
    }
    g.bodies = [...land, ...this.parts];
    if (!this.demo || this.s.long) {
      this.port ??= build(3, () => {})[0];
      this.port.p.z = -56;
      this.port.preparing = true;
      g.bodies.push(this.port);
    }
    this.ally = fighter();
    this.ally.s *= 0.62;
    if (this.help || this.i === 9) g.bodies.push(this.ally);
    this.pose(g);
    note(160, 36, 1.25, 0.12, "triangle");
  }
  pose(g: Game) {
    if (this.i === 1) {
      poseTitan(
        this.parts,
        this.clock,
        this.phase,
        this.age,
        1 - this.life / this.max,
        this.focus,
        this.cross,
        this.mode === "break",
      );
      this.ally.p.set(
        -6 + Math.sin(this.clock),
        1 + Math.sin(this.clock * 2),
        -8,
      );
      return;
    }
    const t = this.clock,
      osc = Math.sin(t * (0.7 + this.i * 0.07)),
      x =
        this.i === 6
          ? -g.pos.x * 0.7
          : osc * [2, 1, 5, 1, 2, 1, 4, 3, 2, 2][this.i];
    const y = 2.85 + Math.cos(t * 1.5) * ([0, 7].includes(this.i) ? 2 : 0.75);
    this.parts.forEach((b, j) => {
      const s = j === 2 ? 0 : j === 0 ? -1 : 1,
        off = j < this.phase || this.mode === "break";
      const k = off
        ? Math.min(
            1,
            (j === (this.mode === "break" ? 2 : this.phase - 1)
              ? this.age
              : 1) * 1.4,
          )
        : 0;
      b.p.set(x + s * k * 21, y - k * 14, -26 - k * 5);
      b.q.setFromEuler(
        new rotation(
          0.04 * osc,
          Math.sin(t) * 0.08,
          s *
            ((this.i === 0 || this.i === 7 ? 0.22 : 0.055) * Math.sin(t * 3) +
              k * 1.7) +
            (this.i === 8 ? t * 0.42 : 0),
        ),
      );
    });
    this.focus
      .set(
        this.phase === 2
          ? 0
          : (this.phase === 0 ? -1 : 1) * (this.i === 4 ? 9 : 12),
        this.phase === 2 ? 0 : this.i === 6 ? -2 : 1,
        5,
      )
      .multiplyScalar(this.parts[this.phase].s)
      .applyQuaternion(this.parts[this.phase].q)
      .add(this.parts[this.phase].p);
    this.ally.p.set(-8 + Math.sin(t) * 1.7, 1.4 + Math.cos(t * 2), -9);
  }
  strike(g: Game, n: number) {
    if (this.mode !== "fight") return;
    if (this.wing.target) {
      this.wing.hit(g, g.reactions, 0, n);
      if (!this.wing.target) this.energy = Math.min(100, this.energy + 12);
      return;
    }
    if (this.gate) {
      if (this.action !== "fire") return;
      if (--this.gate > 0) return;
      note(450, 1200, 0.32);
      return;
    }
    const crit = g.impactFX.hit(g, this.focus, n >= 3);
    this.life = Math.max(
      0,
      this.life - n - (crit ? 2 : 0) - g.kit.impact(g, this.focus, crit),
    );

    this.energy = Math.min(100, this.energy + 1.5);

    const p = this.focus.clone();
    g.flashes.push({ p, m: this.color, big: false, life: 0.18 });
    if (this.life <= 0 || this.max - this.life - this.lastCut >= 3) {
      this.lastCut = this.max - this.life;
      this.debris.impact(
        g,
        this.parts[this.phase],
        p,
        this.color,
        1 - this.life / this.max + Math.min(1.6, n * 0.13),
        this.life <= 0,
      );
    }
    if (this.life > 0) return;
    this.burst(g, p);
    this.lastCut = 0;
    this.slow = this.phase === 2 ? 0.55 : 0.26;
    for (const off of [-1, 1])
      this.debris.impact(
        g,
        this.parts[this.phase],
        p.clone().add(new V(off * 2, off, 0)),
        this.color,
        1,
        true,
      );
    this.age = 0;
    g.shots = [];
    this.attack = this.warning = 0;
    if (this.phase === 2) {
      this.points = Math.round(
        1000 +
          this.i * 125 +
          g.hp * 5 +
          this.wing.loot +
          this.patrolScore +
          (this.help ? 100 : 0) +
          (this.s.legs?.[this.i] === 3 ? 1200 : 0) +
          Math.max(0, 600 - this.runTime * 2),
      );
      this.set("break");
      return;
    }
    this.phase++;
    this.life = this.max;
    this.gate = this.actionForSeal() === "fire" ? 6 : 1;
    g.mag = g.boost = g.dash = g.pull = 0;
  }
  actionForSeal() {
    return actions[this.i].split(",")[this.phase - 1];
  }
  burst(g: Game, p: V) {
    fracture(true);
    g.rumble = 0.22;
    g.fractureTime = 1.85;
    g.flashes.push({ p, m: this.color, big: true, life: 0.7 });
    for (let k = 0; k < 175 && g.dust.length < 410; k++)
      g.dust.push({
        p: p.clone(),
        m: k % 3 ? this.color : this.chapter[8],
        v: new V(
          Math.cos(k * 2.4),
          Math.sin(k * 2.4),
          Math.sin(k * 1.7) + 0.3,
        ).multiplyScalar(3 + (k % 14)),
        size: 0.15 + (k % 8) * 0.08,
        life: 1 + g.random() * 1.6,
      });
    if (g.vibration) navigator.vibrate?.([18, 25, 35]);
  }
  finish() {
    if (this.done) return;
    this.done = true;
    this.reward = this.demo ? 0 : complete(this.s, this.i);
    this.daily = this.demo ? 0 : (this.logRun?.(this.points) ?? 0);
    if (this.reward) this.reward += this.wing.loot;
    this.save(this.reward + this.daily, this.reward ? 100 : 0);
    this.results(true);
  }
  results(won: boolean) {
    this.set(won ? "end" : "lost");
    const d = dialog(),
      last = this.i === 9;
    const gift = unlock.indexOf(this.i + 1);
    d.innerHTML = `<div class="decision"><small>${won ? routes[this.i] + (this.demo ? "" : "　·　" + this.points + " PTS" + (this.daily ? "　·　DAILY +180" : "")) : "CHECKPOINT · " + title(this.i)}</small><h1>${won ? (last ? "Last Signal · Finale" : "Beacon restored") : "Shield depleted"}</h1><p>${won ? (this.help ? "Your crew is safe. " : this.i === 1 ? "The convoy handled the final evacuation. " : "") + this.chapter[6] : "Your crew and power are saved. Dodge the red trail or tap boost to escape."}</p><strong>${won && this.reward ? "⬡ +" + this.reward + "　✦ +100 XP" + (gift > 0 ? "　◆ " + abilities[gift] + " unlocked" : "") : won ? (this.demo ? (this.patrolScore ? "Practice run" : "Practice · " + this.points + " pts") : "Replay complete") : this.chapter[2]}</strong><footer><button id="exitBook">Home</button><button class="sun" id="advance">${!won ? "Try again" : this.demo ? "Replay" : last ? "Chapters" : "Next chapter ›"}</button></footer></div>`;
    if (won && this.patrolScore) {
      const breakdown = document.createElement("div");
      breakdown.className = "tally23";
      breakdown.textContent =
        "Flight " +
        (this.points - this.patrolScore) +
        "　+　Adventure " +
        this.patrolScore +
        "　=　" +
        this.points +
        " pts";
      d.querySelector("footer")!.before(breakdown);
    }
    d.oncancel = (e) => e.preventDefault();
    d.onclick = (e) => {
      const b = (e.target as Element).closest("button");
      if (!b) return;
      d.close();
      if (this.demo && won && b.id === "advance") {
        location.hash = this.s.long ? "adventure" : "titan";
        location.reload();
        return;
      }
      if (b.id === "exitBook") {
        if (this.demo) {
          location.assign("/");
          return;
        }
        location.reload();
        return;
      }
      if (!won) {
        this.ready = true;
        return;
      }
      if (last) {
        sessionStorage.setItem("book", "1");
        location.reload();
      } else this.next(this.i + 1);
    };
    d.showModal();
  }
  step(g: Game, dt: number, sense: number, vibe: boolean) {
    if (this.ready) {
      this.ready = false;
      this.arena(g, this.mode === "lost");
      return;
    }
    if (dialog().open) return;
    if (this.mode === "mission" || this.mode === "fight") this.runTime += dt;
    if (this.slow > 0) {
      this.slow -= dt;
      dt *= 0.32;
    }
    this.wing.flash = Math.max(0, this.wing.flash - dt);
    this.debris.tick(dt, g.pull || g.kit.has(2) ? g.pos : undefined);
    if (this.boss) g.reactions.tick(dt);
    this.age += dt;
    if (this.mode === "intro" || this.mode === "reveal") {
      if (this.age > (this.mode === "reveal" ? 3.8 : this.i === 0 ? 10 : 5.6))
        this.skip(g);
      else if (this.mode === "reveal") {
        this.clock += dt;
        this.pose(g);
      }
      return;
    }
    if (this.patrol) {
      const before = this.patrol.count,
        streak = this.patrol.combo;
      const finished = this.patrol.step(g, dt);
      if (this.patrol.count !== before || this.patrol.combo !== streak) {
        const prior = this.patrolScore;
        this.patrolScore += this.patrol.award;
        if (prior < convoyTarget && this.patrolScore >= convoyTarget) {
          this.patrol.feedback = "2,000 pts · Bonus shield on delivery";
          note(740, 1530, 0.35);
        }
        this.s.patrolScores![this.i] = this.patrolScore;
        this.s.streaks![this.i] = finished ? 0 : this.patrol.combo;
        if (finished) this.s.legs![this.i] = this.stage + 1;
        this.s.times![this.i] = this.runTime;
        this.s.patrolCounts![this.i] = finished ? 0 : this.patrol.count;
        this.save(0, 0);
      }
      if (finished) {
        const message = this.patrol.feedback;
        this.patrol = undefined;
        this.age = 0;
        g.shots = [];
        g.firing = false;
        this.course?.spawn(g);
        this.course?.say(
          this.stage === 2
            ? "Convoy safe · +" +
                this.fleetShields +
                " boss shield" +
                (this.fleetShields > 1 ? "s" : "")
            : message + (this.demo ? "" : " · Saved"),
        );
      }
      return;
    }
    if (this.mode === "mission") {
      const c = this.course!;
      if (this.route) {
        if (g.pull) {
          this.help = true;
          this.route = false;
          g.mag = g.pull = 0;
          this.s.allies |= 1 << this.i;
          this.save(0, 0);
          c.say("Pilot rescued · +1 boss shield");
        }
        return;
      }
      g.vibration = vibe;
      if (c.step(g, dt, this.heavy)) this.advance(g, c);
      this.focus.copy(c.focus);
      return;
    }
    if (!this.boss) return;
    g.elapsed += dt;
    g.vibration = vibe;
    for (const k of [
      "boost",
      "dash",
      "mag",
      "pull",
      "rumble",
      "hurt",
      "fractureTime",
      "charge",
      "contact",
    ] as const)
      g[k] = Math.max(0, g[k] - dt);
    g.kick *= 0.7;
    g.moveDust(dt);
    g.flashes = g.flashes.filter((a) => (a.life -= dt) > 0);
    if (this.mode === "break") {
      for (const k of [0.18, 0.47, 0.82, 1.17]) {
        if (this.age >= k && this.age - dt < k) {
          const b = this.parts[2];
          const p = b.p
            .clone()
            .add(new V(Math.sin(k * 14) * 2, Math.cos(k * 10) * 2, 2));
          this.debris.impact(g, b, p, k < 0.6 ? "orange" : this.color, 1, true);
          this.burst(g, p);
        }
      }
      this.pose(g);
      if (this.age > 1.3 && (!this.demo || this.s.long)) {
        if (this.port) this.port.preparing = false;
        g.prev.copy(g.pos);
        g.pos.lerp(g.kit.temp.set(0, 0, -47), 0.014);
        g.speed = 15;
      }
      if (this.age > (this.demo && !this.s.long ? 2.8 : 5.8)) this.finish();
      return;
    }
    const x =
        input.x +
        input.padX +
        Number(keys.has("KeyD")) -
        Number(keys.has("KeyA")),
      y =
        input.y +
        input.padY +
        Number(keys.has("KeyS")) -
        Number(keys.has("KeyW"));
    g.prev.copy(g.pos);
    g.bank += (-x * 0.46 - g.bank) * 0.12;
    if (this.perk === 5 && g.dash && !this.dashed) this.strike(g, 3);
    this.dashed = !!g.dash;
    const pace =
      (g.dash ? 12 : 7) * g.kit.thrust * sense * (g.model === 1 ? 1.18 : 1);
    g.pos.x = clamp(g.pos.x + x * pace * dt + input.dx * 10, -7, 7);
    g.pos.y = clamp(g.pos.y - y * pace * dt - input.dy * 9, -3.4, 4.4);
    input.dx = input.dy = 0;
    this.freeze = Math.max(0, this.freeze - dt);
    this.rapid = Math.max(0, this.rapid - dt);
    if (this.i === 1 && this.phase === 2 && !this.gate && this.cross < 1) {
      this.cross = Math.min(1, this.cross + dt * 0.62);
      g.pos.multiplyScalar(0.93);
      this.pose(g);
      return;
    }
    const delta =
      dt *
      (this.freeze ? 0.15 : this.perk === 2 ? 0.7 : 1) *
      (g.reactions.cold ? 0.55 : 1);
    const previous = this.clock;
    this.clock += delta;
    if (
      this.help &&
      !this.gate &&
      Math.floor(this.clock * 0.84) > Math.floor(previous * 0.84) &&
      this.life > 1
    )
      this.strike(g, 0.75);

    if (this.i === 4 && this.warning && !g.dash)
      g.pos.x += Math.sin(this.clock * 3) * dt * 1.5;
    if (this.i === 7 && this.warning && g.pull) {
      this.warning = this.attack = 0;
      this.energy = Math.min(100, this.energy + 30);
      note(700, 1500, 0.25);
    }
    if (this.i === 6 && this.warning)
      this.hazard.x += (g.pos.x - this.hazard.x) * 0.018;
    if (this.i === 2 && this.warning) this.style = this.phase === 1 ? 0 : 3;
    if (this.i === 0 && this.warning)
      this.hazard.x += dt * Math.sin(this.clock * 3);

    this.pose(g);

    if (
      !this.gate &&
      !this.warning &&
      this.wing.wave !== this.phase &&
      this.life <= this.max * 0.78 &&
      this.life > 3
    ) {
      this.wing.deploy(this.i, this.phase, true);
      this.attack = 0;
      note(170, 570, 0.34, 0.08);
    }
    if (this.wing.target) {
      const hp = g.hp;
      this.wing.step(g, dt, g.reactions);
      if (g.hp < hp && this.shield) {
        this.shield--;
        g.hp = hp;
        g.hurt = 0;
      }
      if (!g.hp) {
        this.results(false);
        return;
      }
      this.focus.copy(this.wing.target.p);
    }
    hum(2 + Math.abs(x));
    if (
      this.gate &&
      ((this.action === "boost" && g.dash) || (this.action === "mag" && g.pull))
    ) {
      this.gate = 0;
      note(290, 1200, 0.35);
    }
    if (this.special) {
      this.special = false;
      if (this.energy >= 50 && !this.gate) {
        const a = this.s.pair[this.slot];
        this.energy -= 50;
        if (a === 0) {
          this.shield = Math.max(this.shield, Math.min(3, this.shield + 1));
          g.hp = Math.min(100, g.hp + 8);
        }
        if (a === 2) this.freeze = 4;
        if (a === 3) this.rapid = 4;
        if (a === 4) this.attack = this.warning = 0;
        note(120, 1400, 0.48);
        this.launch(g, a);
      }
    }
    g.firing =
      input.fire || !!input.padFire || keys.has("Space") || g.fireQueued;
    g.fireQueued = false;
    if (g.firing && !g.charge) {
      g.charge =
        (this.rapid || this.perk === 6 ? 0.106 : 0.155) /
        (1 +
          g.arcade.levels[2] * 0.06 +
          (g.model === 0 ? 0.12 : g.model === 4 ? 0.27 : 0));
      g.charge *= guns[this.gun].interval / (0.14 * g.kit.rate);
      this.launch(g);
    }
    for (const shot of g.shots) {
      if (!arrives(shot, this.focus, dt)) continue;
      shot.life = 0;
      const id = shot.gun ?? 0,
        n = shot.goal?.x ?? 1,
        phase = this.phase;
      if (this.wing.target) {
        this.wing.hit(g, g.reactions, id, n);
        if (this.wing.target) this.focus.copy(this.wing.target.p);
        else {
          this.pose(g);
          this.energy = Math.min(100, this.energy + 12);
        }
      } else {
        this.strike(g, n + (this.gate ? 0 : g.reactions.hit(id, this.focus)));
      }
      if (this.phase !== phase || this.mode !== "fight") break;
    }
    g.shots = g.shots.filter((a) => a.life > 0);
    if (this.mode !== "fight") return;
    if (this.i === 1 && this.phase === 2 && this.gate) return;
    if (this.wing.target) return;
    this.attack += delta;
    const period =
      this.i === 1
        ? 3.45 - this.phase * 0.34
        : 3.9 - this.i * 0.105 - this.phase * 0.19;
    if (this.attack >= period - 1.35 && !this.warning) {
      this.warning = 1.35;
      this.hazard.copy(g.pos);
      this.style = [0, 2, 3, 0, 1, 2, 0, 1, 2, 3][this.i];
      if (this.i === 3) this.style = this.phase;
      if (this.phase === 2) this.style = (this.style + 1) % 4;
      if (this.i === 1) this.style = [2, 1, 3][this.phase];
      if (this.i === 9)
        this.style = (this.phase + Math.floor(this.clock / 2)) % 4;
      if (this.i === 5 && !this.gate)
        this.life = Math.min(this.max, this.life + 3);
      if (this.i === 3 && this.phase === 2) this.gate = 3;
      note(250, 85, 0.44, 0.08);
    }
    if (this.warning) {
      this.warning = Math.max(0.001, this.warning - delta);
      if (this.i === 8) g.pos.lerp(this.hazard, 0.009);
    }
    if (this.attack >= period) {
      this.attack = this.warning = 0;
      const hx = Math.abs(this.hazard.x - g.pos.x),
        hy = Math.abs(this.hazard.y - g.pos.y);
      const hit = [
        hx < 2.1,
        hy < 1.45,
        Math.hypot(hx, hy) < 2.4,
        hx < 1.4 || hy < 1.1,
      ][this.style];
      if (hit && !g.dash && !g.kit.cloak) {
        if (this.shield) this.shield--;
        else {
          g.hp = Math.max(
            0,
            g.hp - (g.model === 6 ? 12 : 17 + this.i) * g.kit.armor,
          );
          g.hurt = 1.35;
          g.rumble = 0.16;
          fracture(false);
        }
      } else
        this.energy = Math.min(
          100,
          this.energy + (g.impactFX.evade(g) ? 36 : 18),
        );
      if (g.hp === 0) this.results(false);
    }
  }
  launch(g: Game, a?: number) {
    if (a === undefined) {
      this.volleys++;
      const bonus =
        this.perk === 3 && this.volleys % 4 === 0
          ? 2
          : this.perk === 4 && this.volleys % 5 === 0
            ? 2
            : 0;
      volley(g, this.focus, this.gun, this.perk === 0 || g.model === 9, bonus);
      return;
    }
    g.side *= -1;
    g.kick = 1;
    const damage = [5, 12, 6, 7, 10, 18][a];

    const p = g.pos.clone().add(new V(g.side * 1.14, 0.3, 0));
    g.shots.push({
      p,
      kind: [2, 3, 0, 1, 4, 3][a],
      dir: this.focus.clone().sub(p).normalize(),
      wide: false,
      life: 1.6,
      side: g.side,
      mega: true,
      goal: new V(damage * g.kit.special, 0, 0),
    });
    note(485, 74, 0.105, 0.06, "triangle");
  }
  draw(g: Game, view: View, reduced: boolean) {
    const { camera, cubes, lights } = view,
      t = reduced ? 0 : this.clock;
    this.debris.draw(view, reduced);
    if (
      this.mode === "break" &&
      (!this.demo || this.s.long) &&
      this.age > 1.3
    ) {
      const p = g.kit.temp;
      for (let j = 0; j < 7; j++)
        for (const sign of [-1, 1]) {
          p.set(sign * 4.6, -1.05, -40 - j * 2.1);
          lights.addOne(p, "aqua", 2.4, 0, 0.65);
        }
    }
    this.wing.draw(view, g.reactions, reduced);
    const film = document.body.classList.contains("film");
    if (this.mode === "intro") {
      if (!reduced) {
        const k = Math.max(0, 1 - this.age / (this.i === 0 ? 10 : 5.6));
        camera.position.add(new V(Math.sin(k * 3.4) * 6, k * 3, -k * 6));
        camera.lookAt(g.pos.clone().add(new V(0, 1.5, -4)));
      }
      for (let n = 0; n < 10; n++) {
        const p = new V((n - 4.5) * 2.4, 6 + Math.cos(n) * 0.6, g.pos.z - 16);
        const lit = this.age < n * 0.57 + 1;
        cubes.addOne(p, lit ? "hot" : "night", 0.6, n);
        if (lit) lights.addOne(p, "amber", 5, 0, 0.98);
      }
    }
    if (this.patrol) {
      this.focus.copy(this.patrol.mark);
      this.patrol.draw(g, view, reduced);
      camera.position.x *= 0.65;
      camera.position.y = 2.3 + g.pos.y * 0.75;
    } else if (this.mode === "mission") {
      const c = this.course!;
      c.draw(g, view, reduced);
      this.focus.copy(c.focus);
      camera.position.x *= 0.64;
      camera.position.y = 2.35 + g.pos.y * 0.76;
      if (this.route || this.help) {
        this.survivor.p
          .copy(g.pos)
          .add(
            this.route ? new V(-3, 2, -7) : new V(-6, 0.5 + Math.sin(t), -7),
          );
        if (this.route) this.focus.copy(this.survivor.p);
      }
    }
    if (this.boss) {
      zone.value = [0, 1, 2, 1, 2, 0, 3, 2, 1, 3][this.i];
      biome.value = [2, 1, 2, 4, 5, 2, 1, 5, 3, 1][this.i];
      ember.value.set(
        this.focus.x,
        this.focus.y,
        this.focus.z,
        this.wing.target ? 0.19 : 0.56,
      );
      camera.position.x *= 0.43;
      if (this.i === 1) {
        if (this.cross === 0)
          for (const s of [-1, 1])
            for (let k = 0; k < 4; k++) {
              const a = t * 0.4 + k * 1.6;
              const q = new V(
                s * (4.6 + 2.3 * k + 0.5 * Math.cos(a)),
                -5.4 - k * 0.91 + Math.sin(a) * 0.46,
                -6.7 - k * 2,
              );
              cubes.addOne(q, "amber", 1.19 + k * 0.08, a);
              lights.addOne(q, "orange", 4.4, 0, 0.75);
            }
        for (let j = 0; j < 42; j++) {
          const a = j * 2.4,
            r = 5 + (j % 13);
          const p = new V(Math.sin(a) * r, Math.cos(a) * r, -12 - (j % 12));
          if (Math.abs(p.y) > 5 || Math.abs(p.x) > 10) {
            view.stones.addOne(
              p,
              j % 4 ? "rock" : "light",
              0.28 + (j % 4) * 0.17,
              t * 0.32 + j,
            );
          }
        }
        const transition = Math.sin(Math.PI * this.cross);
        if (!reduced) camera.fov += transition * 14;
        camera.updateProjectionMatrix();
        for (const side of [-1, 1]) {
          const b = this.parts[side < 0 ? 0 : 1];
          const pos = b.world(new V(-side * 6, 0, 6));
          lights.addOne(pos, "amber", 11, 0, 0.68);
          for (let j = 0; j < 31; j++) {
            const a = j * 2.38 + t * 0.35,
              r = 1 + (j % 6);
            const q = pos
              .clone()
              .add(new V(Math.sin(a) * r, Math.cos(a) * r, j % 7));
            cubes.addOne(q, j % 4 ? "amber" : "rock", 0.18 + (j % 5) * 0.12, a);
            if (j % 4) lights.addOne(q, "orange", 1.8, 0, 0.54);
          }
        }
        if (this.phase === 2 && this.cross < 1)
          for (let j = 0; j < 54; j++) {
            const a = (j * Math.PI) / 27;
            cubes.addOne(
              new V(
                4 * Math.cos(a),
                1 + 4 * Math.sin(a),
                -19 + this.cross * 24,
              ),
              "aqua",
              0.27,
              a,
            );
          }
      }
      camera.position.y = 2.45 + g.pos.y * 0.76;
      if (
        this.mode === "break" &&
        this.age > 1.3 &&
        (!this.demo || this.s.long)
      ) {
        zone.value = 3;
        biome.value = 0;
        ember.value.w = 0;
        camera.position.y = 2.6;
        if (!reduced) camera.lookAt(0, 0, -52);
      }
      if (this.mode === "reveal" && !reduced) {
        const k = Math.max(0, 1 - this.age / 3.8);
        camera.position.set(
          k * 9,
          2.45 + k * 4,
          10 - (this.i === 1 ? 10 : 21) * k,
        );
        camera.lookAt(0, 3, -26);
      }
      for (let j = 0; j < 3; j++)
        if (this.i !== 1 && j >= this.phase) {
          const b = this.parts[j];
          const p = b.p
            .clone()
            .add(new V(j === 2 ? 0 : j === 0 ? -6 : 6, 1, 3));
          lights.addOne(p, this.color, 9, 0, 0.42);
        }
      lights.addOne(this.focus, this.color, 5, 0, 0.54);
      for (let k = 0; k < 28; k++) {
        const a = t * 1.45 + (k * Math.PI) / 14,
          p = this.focus
            .clone()
            .add(new V(Math.cos(a) * 1.62, Math.sin(a) * 1.62, 1.25));
        cubes.addOne(
          p,
          this.gate ? "pink" : this.wing.target ? "red" : "hot",
          0.15,
          a,
        );
      }
      if (this.i === 2 && this.phase < 2) {
        for (const side of [-1, 1])
          for (let j = 0; j < 24; j++) {
            const a = j * 0.32 + t,
              p = new V((j - 12) * 1.2, side * 7 + Math.sin(a) * 1.4, -30);
            cubes.addOne(p, "blue", 1.1, a);
            lights.addOne(p, "pink", 2, 0, 0.45);
          }
      }
      if (this.i === 9 && this.phase === 2) {
        for (let j = 0; j < 10; j++) {
          const p = new V((j - 4.5) * 2, 9, -22);
          cubes.addOne(p, "gold", 0.68, j);
          lights.addOne(p, "amber", 3);
        }
      }
      if (this.warning) {
        const v = this.hazard;
        for (let n = -32; n <= 32; n++) {
          const a = (n * Math.PI) / 32;
          const spots = [
            new V(v.x, n * 0.27, 0),
            new V(n * 0.43, v.y, 0),
            new V(v.x + Math.cos(a) * 2.4, v.y + Math.sin(a) * 2.4, 0),
          ];
          for (const p of this.style === 3
            ? spots.slice(0, 2)
            : [spots[this.style]]) {
            cubes.addOne(p, "ruby", 0.2, a);
            lights.addOne(p, "red", 1.48, 0, 0.58);
          }
        }
        const bolt = this.focus.clone().lerp(v, 1 - this.warning / 1.35);
        cubes.addOne(bolt, "red", 1.23, t);
        lights.addOne(bolt, "red", 5);
      }
    }
    if (this.boss && this.help) {
      const beam = this.ally.p
        .clone()
        .lerp(this.focus, (this.clock * 0.84) % 1);
      cubes.addOne(beam, "mint", 0.36, t);
      lights.addOne(beam, "aqua", 1.25);
    }
    if (!film) {
      camera.updateMatrixWorld();
      const screen = this.focus.clone().project(camera);
      el("aim").style.left = clamp(50 + 50 * screen.x, 5, 95) + "%";
      el("aim").style.top = clamp(50 - 50 * screen.y, 10, 89) + "%";
    }
  }
  ui(g: Game) {
    const [z, name, boss, voice] = this.chapter,
      film = document.body.classList.contains("film");
    el("sceneText").hidden = !film;
    el("skipScene").hidden = !film;
    el("sceneTitle").textContent =
      this.mode === "intro"
        ? name
        : this.mode === "break"
          ? this.age > 1.3 && (!this.demo || this.s.long)
            ? "Returning to port"
            : routes[this.i]
          : boss;
    el("voice").textContent =
      this.mode === "intro"
        ? this.i === 0 && this.age < 4
          ? "Sunset Port • Ten beacons. One grid. Then silence…"
          : voice
        : this.mode === "break"
          ? this.chapter[6]
          : hazards[this.i] + " • Dodge the red trail";
    el("region").textContent =
      title(this.i) + "　" + systems[z][0].toUpperCase();
    el("missionLabel").textContent = this.boss
      ? boss + "　" + (this.phase + 1) + "/3"
      : name + "　" + Math.min(3, this.stage + 1) + "/3";
    const bar = el("bossLife") as HTMLProgressElement;
    if (!this.patrol) bar.removeAttribute("aria-valuetext");
    bar.value = this.boss ? this.life / this.max : this.stage / 3;
    el("skillBar").hidden = !this.boss || film;
    el("guide").hidden = true;
    el("weapon").hidden = film || (!!this.patrol && this.stage !== 1);
    el("weapon").textContent = guns[this.gun].name + " ⇄";
    el("detour").hidden = !!this.flying?.wait || this.help || this.boss || film;

    el("detour").textContent = this.route
      ? "Back to mission"
      : "Rescue pilot +1 ⬡";
    el("skill").textContent =
      abilities[this.s.pair[this.slot]] + "　" + Math.floor(this.energy) + "%";
    (el("skill") as HTMLButtonElement).disabled =
      this.energy < 50 || !!this.gate;
    el("swap").hidden = this.s.pair[0] === this.s.pair[1];
    const a = this.action;
    el("fiction").dataset.mode = this.mode;
    el("fiction").dataset.action = this.patrol
      ? ["steer", "fire", "mag"][this.stage]
      : a;
    el("radioLine").hidden = this.mode !== "mission" || this.age > 4.3;
    el("radioLine").textContent = this.route
      ? "Distress call • Pick us up for an extra shield."
      : radio[this.i][this.stage] || "";
    el("tip").hidden = film;
    el("tip").textContent = this.boss
      ? this.warning
        ? "⚠ " + hazards[this.i] + " · Dodge!"
        : this.gate
          ? "Seal • " + controls[a]
          : (this.shield ? "⬡ " + this.shield + "  ·  " : "") +
            bonuses[this.perk] +
            " · Fire"
      : "";
    if (this.boss && this.i === 7 && this.warning)
      el("tip").textContent = "Ion charge · Tap bolt to reflect";
    if (this.boss && this.i === 1 && !film) {
      el("missionLabel").textContent = [
        "Honey Titan · Left vein",
        "Honey Titan · Right vein",
        "Honey Titan · Heart",
      ][this.phase];
      if (this.warning)
        el("tip").textContent = [
          "Rockfall · Leave the circle",
          "Shockwave · Dodge up",
          "Cross strike · Dodge diagonally",
        ][this.phase];
      if (this.phase === 2 && this.cross < 1)
        el("tip").textContent = this.gate
          ? "Gate open · Tap double arrow"
          : "Core dive";
    }
    if (this.patrol) {
      const p = this.patrol;
      el("missionLabel").textContent = p.title + " · " + p.count + "/" + p.goal;
      bar.value = p.fraction;
      bar.setAttribute(
        "aria-valuetext",
        p.count + " of " + p.goal + " complete · " + p.readout,
      );
      el("region").textContent =
        ["01　CONVOY", "02　PIRATES", "03　CARGO"][p.stage] +
        "　›　" +
        boss.toUpperCase();
      el("detour").hidden = true;
      el("guide").hidden = p.stage !== 0;
      el("guide").textContent = p.assist ? "Auto route ✓" : "◎ Auto route";
      el("radioLine").textContent =
        p.stage === 2
          ? "Pilot • Finish with 2,000 pts for an extra boss shield."
          : p.radio;
      el("tip").textContent = p.hint;
    }
    const c = this.flying;
    el("routeReadout").hidden = true;
    const status = el("earned");
    status.hidden = !c || !c.notice || film;
    if (this.patrol) {
      const p = this.patrol;
      const info = el("routeReadout");
      info.hidden = false;
      info.textContent = p.readout;
      if (p.hit > 0 && p.feedback) {
        el("radioLine").hidden = true;
        status.hidden = false;
        if (status.textContent !== p.feedback) status.textContent = p.feedback;
      }
    }
    if (c) {
      if (status.textContent !== c.message) status.textContent = c.message;
      el("radioLine").hidden = !(
        c.node % 3 === 2 &&
        c.age < 3 &&
        !c.wait &&
        !this.route &&
        !c.notice
      );
      const o = c.objective;
      const current = c.node + 1;
      el("missionLabel").textContent = this.route
        ? "Rescue the pilot"
        : current + "/9  ·  " + (c.wait ? "Collecting cubes" : o.name);
      el("region").textContent =
        title(this.i) +
        "  " +
        systems[z][0].toUpperCase() +
        "   ›   " +
        boss.toUpperCase();
      bar.value = (c.node + (c.wait ? 1 : Math.max(0, 1 - c.hp / c.max))) / 9;
      el("tip").textContent = this.route
        ? "Tap bolt · Gain a shield"
        : c.wait
          ? "Gold cubes fly to you"
          : c.warning
            ? c.escape
            : c.armed
              ? "Locked in · Approaching"
              : o.action === "fire"
                ? o.kind === "rock"
                  ? "Hold fire · Earn credits and rapid fire"
                  : o.kind === "pirate"
                    ? "Hold fire · Destroy the pirate"
                    : "Hold fire · Open the gate"
                : o.action === "mag"
                  ? "Tap bolt · Pull the signal"
                  : "Double arrow · Fly through the gate";
      el("load").textContent = Math.floor(c.distance) + " / 540 m";
      el("routeReadout").textContent = c.wait
        ? "✓  " + g.hold.items.length + "/3 cubes"
        : o.action === "fire"
          ? "◆  " + Math.ceil(c.hp) + " / " + c.max
          : c.armed
            ? "✓ Ready"
            : "Gate " + (1 + Math.floor(c.node / 3)) + "/3";
      el("routeReadout").hidden = false;
      if (c.burst > 0 && !c.notice && !c.wait)
        el("routeReadout").textContent += "  ϟ " + Math.ceil(c.burst) + "s";
      if (this.route) el("routeReadout").hidden = true;
      else if (
        !c.skyway.bonus &&
        c.skyway.cacheZ > c.distance &&
        c.skyway.cacheZ - c.distance < 30 &&
        !c.warning &&
        !c.notice
      ) {
        el("earned").hidden = false;
        el("earned").textContent =
          c.skyway.side > 0 ? "Bonus · Fly right  ›" : "‹  Fly left · Bonus";
      }

      el("bar").style.width = c.distance / 5.4 + "%";
    }
    if (this.boss) {
      el("load").textContent = "Phase " + (this.phase + 1) + "/3";
      if (
        !film &&
        !this.warning &&
        !this.gate &&
        !(this.i === 1 && this.phase === 2 && this.cross < 1)
      ) {
        el("tip").textContent =
          "Hold fire · " +
          (this.energy >= 50
            ? "Use your power at top left"
            : bonuses[this.perk]);
      }
    }
    if (this.patrol) {
      el("load").textContent = this.patrolScore + " pts";
      el("bar").style.width =
        Math.min(100, (this.patrolScore / convoyTarget) * 100) + "%";
    }
    const normalRate = this.perk === 2 ? 0.7 : 1;
    if (
      this.boss &&
      !film &&
      !this.gate &&
      !this.warning &&
      !this.wing.target &&
      this.wing.flash > 0
    ) {
      el("earned").hidden = false;
      el("earned").textContent = "Escorts cleared · +12 energy";
    }
    if (this.wing.target) {
      const u = this.wing.target;
      bar.value = Math.max(0, u.hp / u.max);
      el("missionLabel").textContent =
        types[u.role] + " · " + this.wing.units.length + " left";
      el("tip").textContent = this.wing.warning
        ? "Dodge · Leave the red circle"
        : u.role === 8
          ? "Break the relay · Shields linked"
          : u.role === 9
            ? "Stop the corsair stealing your bounty"
            : u.role === 7
              ? "Destroy the repair ship"
              : u.role === 10
                ? "Rear ambush · Fire"
                : u.role === 2
                  ? "Armor · Try Heavy Cube"
                  : this.wing.units.length > 1
                    ? "Hold fire · Thunder chains between ships"
                    : "Destroy the escort · +12 energy";
    }
    const cold = g.reactions.cold;
    const frozen = Math.min(this.freeze, this.warning / 0.15);
    const remaining =
      this.patrol?.warning ||
      (this.wing.warning || c?.warning || 0) / (g.reactions.cold ? 0.55 : 1) ||
      (this.boss
        ? (frozen + Math.max(0, this.warning - frozen * 0.15) / normalRate) /
          (cold ? 0.55 : 1)
        : 0);
    const clock = el("evadeClock");
    clock.hidden = film || !remaining || !!g.dash;
    const perfect = remaining > 0 && remaining <= 0.42 && !g.boost && !g.dash;
    if (!clock.hidden) {
      clock.classList.toggle("ready", perfect);
      clock.textContent = perfect
        ? "» BOOST NOW"
        : "DODGE  " + remaining.toFixed(1) + "s";
    }
    const next = perfect
      ? "boost"
      : this.route
        ? "mag"
        : this.patrol
          ? this.patrol.warning
            ? "stick"
            : this.patrol.drop || this.patrol.assist
              ? ""
              : ["stick", "fire", "mag"][this.patrol.stage]
          : this.wing.warning || c?.warning || this.warning
            ? "stick"
            : a;
    for (const key of ["fire", "mag", "boost", "stick"])
      el(key).classList.toggle(
        "nextAction",
        !film && !c?.wait && (!c?.armed || this.route) && key === next,
      );
    el("tip").classList.toggle(
      "redAlert",
      !!this.wing.warning ||
        !!this.warning ||
        !!this.patrol?.warning ||
        !!this.flying?.warning,
    );
    el("radioLine").dataset.actor = el("radioLine").textContent?.startsWith(
      "Mira",
    )
      ? "mira"
      : el("radioLine").textContent?.startsWith("Pilot")
        ? "pilot"
        : "crew";
  }
}
