import { price, purchase } from "./career";
import { rank, type Pilot } from "./voyage";
import "@fontsource/russo-one/latin-400.css";
import "@fontsource/russo-one/latin-ext-400.css";
import "@fontsource/orbitron/latin-900.css";
import "./home.css";
import { Vector3 as V } from "three";
import { refit } from "./refit";
import { fleet, Craft, chosen } from "./fleet";
import { terrain } from "./massif";
import { biome, zone, View, time } from "./render";
import { el } from "./input";
import { enterScreen } from "./screen";
import { Body, rng } from "./vox";
export class Home {
  trial = false;
  active = true;
  preview!: Pilot;
  selection = chosen();
  selecting = false;
  yaw = 0;
  orbitPitch = 0;
  zoom = 1;
  drag?: number;
  craft: Craft;
  stand = new Body(new V(3, -2.48, -1), 0.16);
  backdrop: Body[];
  constructor(
    private view: View,
    craft: Craft,
    private account: { cash: number },
    private warm: Body[],
    private pilot: Pilot,
    private commit: () => void,
    private launch: (ship: Craft) => void,
  ) {
    for (let x = -23; x <= 23; x++)
      for (let z = -18; z <= 18; z++) {
        const r = Math.hypot(x, z * 1.32);
        if (r > 23) continue;
        this.stand.put(
          x,
          0,
          z,
          r > 21 || Math.abs(r - 15) < 0.58
            ? "aqua"
            : r > 19
              ? "steel"
              : "night",
        );
        if (r > 20) this.stand.put(x, -1, z, x % 6 === 0 ? "gold" : "deep");
      }
    this.craft = craft;
    this.preview = { ...pilot };
    for (const b of this.warm) b.preparing = true;
    this.backdrop = terrain(0).filter((_, i) => i >= 4);
    const moon = this.backdrop.at(-1)!;
    moon.p.set(21, 25, -95);
    moon.s = 1.03;
    const rand = rng(128);
    const clouds = new Body(new V(0, 0, -64), 1.1);
    for (let i = 0; i < 95; i++) {
      const x = Math.floor(rand() * 119 - 59),
        y = Math.floor(-34 + 0.004 * x * x + rand() * 9),
        r = Math.floor(rand() * 8) + 2;
      for (let j = -r; j <= r; j++)
        for (let k = 0; k <= Math.sqrt(r * r - j * j); k++)
          clouds.put(
            x + j,
            y + k,
            i % 5,
            k > r * 0.63 ? "haze" : k > r * 0.32 ? "cloud" : "dusk",
          );
    }
    this.backdrop.push(clouds);
    document.body.classList.add("lobby");
    el("home").hidden = false;
    el("homeCash").textContent = account.cash.toLocaleString("en-US");
    el("fly").onclick = () => {
      if (this.selecting && !this.trial) el("back").click();
      this.active = false;
      for (const b of this.warm) b.preparing = false;
      this.backdrop.length = 0;
      this.warm = [];
      document.body.classList.remove("lobby");
      el("home").hidden = true;
      this.craft.scale.setScalar(1);
      this.launch(this.craft);
      void enterScreen();
    };
    el("refitBtn").onclick = () =>
      refit(
        this.account,
        this.selection,
        this.selection < 3 ||
          (this.selection === 3
            ? rank(this.pilot) >= 2
            : !!(this.pilot.owned & (1 << this.selection))),
        this.commit,
      );
    el("fleet").onclick = () => this.mode(true);
    el("back").onclick = () => {
      this.preview = { ...this.pilot };
      this.change(chosen(), true);
      this.mode(false);
    };
    el("trial").onclick = () => {
      this.trial = true;
      el("fly").click();
    };
    el("confirm").onclick = () => {
      if (this.selection === 3 && rank(this.pilot) < 2) return;
      if (this.selection >= 4 && !(this.pilot.owned & (1 << this.selection))) {
        const cash = purchase(this.pilot, this.selection, this.account.cash);
        if (cash === this.account.cash) return;
        this.account.cash = cash;
      }
      for (const key of ["paint", "engine", "wings", "cockpit"] as const)
        this.pilot[key] = this.preview[key];
      this.commit();
      localStorage.setItem("fleet", String(this.selection));
      this.mode(false);
    };
    el("next").onclick = () => this.change((this.selection + 1) % fleet.length);
    el("prev").onclick = () =>
      this.change((this.selection + fleet.length - 1) % fleet.length);
    el("routes").onclick = () => {
      (el("routeMenu") as HTMLDialogElement).showModal();
    };
    el("expand").hidden = !document.fullscreenEnabled;
    el("expand").onclick = () =>
      document.fullscreenElement ? document.exitFullscreen() : enterScreen();
    const turn = el("turn");
    let previousY = 0;
    turn.onwheel = (e) => {
      if (!this.selecting) return;
      e.preventDefault();
      this.zoom = Math.max(
        0.75,
        Math.min(1.24, this.zoom * Math.exp(-e.deltaY * 0.001)),
      );
    };
    turn.ondblclick = () => {
      this.zoom = 1;
      this.yaw = this.orbitPitch = 0;
    };
    turn.onpointerdown = (e) => {
      previousY = e.clientY;
      this.drag = e.clientX;
      turn.setPointerCapture(e.pointerId);
    };
    turn.onpointermove = (e) => {
      if (this.drag !== undefined) {
        if (this.selecting)
          this.orbitPitch = Math.max(
            -1.7,
            Math.min(0.91, this.orbitPitch + (e.clientY - previousY) * 0.009),
          );
        previousY = e.clientY;
        this.yaw += (e.clientX - this.drag) * 0.012;
        this.drag = e.clientX;
      }
    };
    turn.onlostpointercapture = () => (this.drag = undefined);
    window.addEventListener("keydown", (e) => {
      if (
        !this.active ||
        !this.selecting ||
        document.querySelector("dialog[open]")
      )
        return;
      if (e.key === "ArrowLeft") el("prev").click();
      if (e.key === "ArrowRight") el("next").click();
      if (e.key === "Escape") el("back").click();
    });
    for (const k of ["paint", "wings", "engine", "cockpit"] as const) {
      el(k).onclick = () => {
        this.preview[k] = (this.preview[k] + 1) % (k === "paint" ? 5 : 3);
        this.change(this.selection, true);
      };
    }
    this.change(this.selection);
  }
  mode(select: boolean) {
    this.selecting = select;
    this.orbitPitch = 0;
    this.zoom = 1;
    this.yaw = 0;
    el("garage").hidden = !select;
    el("front").hidden = select;
    el(select ? "confirm" : "fleet").focus({ preventScroll: true });
  }
  change(index: number, refresh = false) {
    if (refresh || index !== this.selection) {
      this.view.scene.remove(this.craft);
      this.craft.traverse((m) => {
        if ("geometry" in m) (m.geometry as { dispose: () => void }).dispose();
      });
      this.craft = new Craft(index, this.preview);
      this.view.scene.add(this.craft);
      this.selection = index;
    }
    this.yaw = 0;
    const [name, role, detail] = fleet[index];
    el("shipName").textContent = name;
    el("model").textContent = name;
    el("className").textContent = role;
    el("buff").textContent = detail;
    el("serial").textContent =
      String(index + 1).padStart(2, "0") +
      " / 10 · " +
      (index < 3 ? "Standard" : index === 3 ? "Rare" : role);
    el("paint").textContent =
      "Paint · " +
      ["Original", "Mint", "Flame", "Rose", "Snow"][this.preview.paint];
    el("cockpit").textContent =
      "Glass · " + ["Blue", "Honey", "Rose"][this.preview.cockpit];
    el("wings").textContent =
      "Wings · " + ["Flat", "Upright", "Arrow"][this.preview.wings];
    el("engine").textContent =
      "Engine · " + ["Ice", "Honey", "Rose"][this.preview.engine];
    if (index >= 4 && !(this.pilot.owned & (1 << index))) {
      const missing = index >= 8 && !this.pilot.forged;
      (el("confirm") as HTMLButtonElement).disabled =
        missing || this.account.cash < price[index];
      el("confirm").textContent = missing
        ? "CRAFT CORE"
        : "BUY · ⬡ " + price[index] + (index >= 8 ? " + 1 ◆" : "");
      return;
    }
    const locked = index === 3 && rank(this.pilot) < 2;
    (el("confirm") as HTMLButtonElement).disabled = locked;
    el("confirm").textContent = locked
      ? "LEVEL 2 REQUIRED"
      : index === chosen()
        ? "SAVE ✓"
        : "SELECT SHIP";
  }
  draw(reduce: boolean) {
    const t = reduce ? 0 : time.value;
    const { camera, cubes, lights } = this.view;
    zone.value = 1;
    biome.value = 1;
    camera.fov = 46;
    camera.position.set(0, 0, 10);
    camera.rotation.set(0, 0, 0);
    camera.updateProjectionMatrix();
    this.stand.p.x = Math.min(2.3, camera.aspect) * 1.82;
    this.view.sync([
      ...this.backdrop,
      ...this.warm,
      ...(this.selecting ? [this.stand] : []),
    ]);
    if (this.selecting)
      for (let i = 0; i < 32; i++) {
        const a = i * 0.19635 + t * 0.43,
          p = new V(
            this.stand.p.x + 3.25 * Math.sin(a),
            -2.37,
            -1 + 2.45 * Math.cos(a),
          );
        lights.addOne(p, "aqua", 1.18, 0, 0.46);
      }
    const ship = this.craft;
    const aspect = Math.min(2.3, camera.aspect);
    ship.scale.setScalar(
      this.zoom * aspect * ([0.765, 0.71, 0.56, 0.62][this.selection] ?? 0.56),
    );
    ship.position.set(aspect * 1.72, 0.39 + 0.16 * Math.sin(t * 1.55), 0);
    ship.rotation.set(
      this.orbitPitch + 0.57 + 0.045 * Math.sin(t),
      0.61 + this.yaw + 0.09 * Math.sin(t * 0.66),
      -0.055 + 0.055 * Math.sin(t * 1.2),
      "XYZ",
    );
    ship.flex(0.09 * Math.sin(t), 0.25);
    ship.updateMatrixWorld();
    for (const side of [-1, 1]) {
      const nozzle = new V(side * 0.77, -0.13, 1.61).applyMatrix4(
        ship.matrixWorld,
      );
      lights.addOne(nozzle, ship.jet, 3, 0, 1.33);
      for (let i = 0; i < 13; i++) {
        const k = (i + t * 6) % 13;
        const p = new V(side * 0.77, -0.13, 1.84 + k * 0.42).applyMatrix4(
          ship.matrixWorld,
        );
        cubes.addOne(p, ship.jet, 0.32 - k * 0.021, k * 0.15, 1.3);
        lights.addOne(p, ship.jet, 1.8 - k * 0.11, 0, 0.61);
      }
    }
    for (let i = 0; i < 84; i++) {
      const p = new V(
        22 * Math.sin(13 * i + t * 0.02),
        12 * Math.cos(3 * i + t * 0.051),
        -13 + 7 * Math.sin(25 * i),
      );
      if (Math.abs(p.y) < 4) continue;
      const m = i % 3 === 0 ? "amber" : "aqua";
      cubes.addOne(p, m, 0.11 + (i % 6) * 0.067, i + t * 0.33);
      lights.addOne(p, m, 2.3, 0, 0.55);
    }
    this.view.draw();
  }
}
