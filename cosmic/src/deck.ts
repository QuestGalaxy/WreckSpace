import * as T from "three";
import type { Game } from "./game";
import { access, worldName } from "./colony";
import { slots, rarities, equipped, relicName, salvage } from "./legacy";
import { festivals } from "./odyssey";
import { types } from "./archipelago";
import { wide } from "./controls";

export function deck(
  panel: HTMLDialogElement,
  read: () => Game,
  ship: T.Group,
  reduce: boolean,
  refresh: () => void,
) {
  let animation = 0,
    filter = -1,
    selected = -1,
    renderer: T.WebGLRenderer | undefined;
  const l = read().space!.c.legacy;
  function stop() {
    cancelAnimationFrame(animation);
  }
  function inventory(section: HTMLElement) {
    const bay = section.querySelector<HTMLElement>(".bay")!;
    const tools = document.createElement("div");
    tools.className = "rack";
    bay.before(tools);
    const summary = document.createElement("p");
    summary.textContent = "Drag an item to its slot or choose Equip.";
    slots.forEach((name, i) => {
      const slot = document.createElement("div"),
        item = equipped(read().space!.c, i);
      slot.textContent = item
        ? relicName(item) + " +" + item.value + "%"
        : name + " · Empty";
      slot.ondragover = (e) => e.preventDefault();
      slot.ondrop = (e) => {
        e.preventDefault();
        const id = Number(e.dataTransfer?.getData("text/plain"));
        if (l.relics.some((r) => r.id === id && r.slot === i))
          panel
            .querySelector<HTMLButtonElement>('[data-act="fit-' + id + '"]')
            ?.click();
      };
      tools.append(slot);
    });
    const select = document.createElement("select");
    select.ariaLabel = "Rarity";
    ["All rarities", ...rarities].forEach((n, i) =>
      select.add(new Option(n, String(i - 1))),
    );
    select.value = String(filter);
    const recycle = document.createElement("button");
    recycle.onclick = (e) => {
      e.stopPropagation();
      const spare = l.relics.filter(
        (r) =>
          r.rank === (filter < 0 ? 0 : filter) &&
          !l.favorites.includes(r.id) &&
          !l.loadout.includes(r.id),
      );
      if (
        spare.length &&
        confirm(
          "Recycle " +
            spare.length +
            " spare " +
            rarities[filter < 0 ? 0 : filter] +
            " items for " +
            spare.reduce((a, r) => a + r.rank + 1, 0) +
            " shards?",
        )
      ) {
        spare.forEach((r) => salvage(read().space!.c, r.id));
        refresh();
      }
    };
    tools.append(select, recycle, summary);
    const cards = bay.querySelectorAll<HTMLElement>("[data-item]");
    for (const card of cards) {
      const r = l.relics.find((r) => r.id === Number(card.dataset.item))!;
      card.ondragstart = (e) =>
        e.dataTransfer?.setData("text/plain", String(r.id));
      const compare = () => {
        const old = equipped(read().space!.c, r.slot);
        summary.textContent =
          slots[r.slot] +
          " · " +
          (old ? relicName(old) + " " + old.value + "%" : "Empty") +
          " → " +
          relicName(r) +
          " " +
          r.value +
          "%";
      };
      card.onmouseenter = compare;
      card.addEventListener("focusin", compare);
    }
    function update() {
      filter = Number(select.value);
      for (const card of cards)
        card.hidden = filter >= 0 && Number(card.dataset.rank) !== filter;
      recycle.textContent =
        "Recycle spare " + rarities[filter < 0 ? 0 : filter];
      recycle.disabled = !l.relics.some(
        (r) =>
          r.rank === (filter < 0 ? 0 : filter) &&
          !l.loadout.includes(r.id) &&
          !l.favorites.includes(r.id),
      );
    }
    select.onchange = update;
    update();
  }
  function draw(page: number, a: number) {
    stop();
    const section = panel.querySelector("section")!;
    if (page === 5) inventory(section);
    if (!wide() || ![1, 3, 5].includes(page)) return;
    const map = page === 1,
      u = read().space!,
      c = u.c;
    const box = document.createElement("div");
    box.className = "viewport" + (map ? " chartView" : "");
    if (map) section.querySelector(".row")!.after(box);
    else section.querySelector(".status35")!.after(box);
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(38, 1, 0.1, 90),
      root = new T.Group();
    scene.add(root);
    try {
      renderer ??= new T.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      // The sector list and equipment controls work without a second WebGL context.
      box.remove();
      return;
    }
    const canvas = renderer.domElement;
    box.append(canvas);
    const caption = document.createElement("span");
    box.append(caption);
    const route = [0, 1, 2, 5, 8, 7, 6, 3, 4, 1, 0];
    const points: T.Mesh[] = [],
      marks: HTMLButtonElement[] = [];
    let npc: T.Mesh | undefined, ring: T.Mesh | undefined;
    if (map) {
      if (selected < 0 || Math.floor(selected / 9) !== a)
        selected = u.galaxy === a ? u.id : a * 9;
      const info = document.createElement("div");
      info.className = "routePlan";
      box.after(info);
      function select(id: number) {
        selected = id;
        const i = id % 9,
          lock = access(c, id);
        const current = id === u.id;
        const activity =
          current && u.od.event >= 0 ? " · " + festivals[u.od.event] : "";
        info.innerHTML =
          "<strong>" +
          worldName(id) +
          "</strong> · " +
          (lock ||
            (a || [3, 5, 7, 8].includes(i) ? "High risk" : "Patrol zone") +
              " · " +
              (i === 8 ? "Guardian" : types[[0, 0, 1, 2, 8, 5, 4, 7][i]]) +
              activity) +
          ' <button data-act="route-' +
          id +
          '" ' +
          (lock ? "disabled" : "") +
          ">" +
          (current ? "Scan & approach" : "Jump & approach") +
          "</button>";
      }
      select(selected);
      for (let i = 0; i < 9; i++) {
        const id = a * 9 + i,
          lock = access(c, id),
          color = lock
            ? 0x455271
            : [
                0x39fff3, 0xf7ac49, 0x4dc9ff, 0xff575e, 0xa381ff, 0xff7cb9,
                0x7de663, 0xff9c6f, 0xeb5072,
              ][(i + a) % 9];
        const planet = new T.Mesh(
          new T.IcosahedronGeometry(i === 4 ? 0.7 : 0.48, 2),
          new T.MeshStandardMaterial({
            color,
            flatShading: true,
            roughness: 0.64,
          }),
        );
        planet.position.set(
          ((i % 3) - 1) * 4.2 + 0.5 * Math.cos(i + a),
          (1 - Math.floor(i / 3)) * 2.07,
          Math.sin(i * 4 + a) * 1.2,
        );
        points.push(planet);
        root.add(planet);
        const mark = document.createElement("button");
        mark.textContent =
          (lock ? "◇ " : u.id === id ? "▸ " : "") + worldName(id);
        mark.onclick = (e) => {
          e.stopPropagation();
          select(id);
        };
        marks.push(mark);
        box.append(mark);
      }
      const path = route.map((i) => points[i].position);
      root.add(
        new T.Line(
          new T.BufferGeometry().setFromPoints(path),
          new T.LineBasicMaterial({
            color: 0x59ccff,
            transparent: true,
            opacity: 0.52,
          }),
        ),
      );
      ring = new T.Mesh(
        new T.TorusGeometry(0.86, 0.022, 6, 64),
        new T.MeshBasicMaterial({ color: 0x80fffc }),
      );
      npc = new T.Mesh(
        new T.OctahedronGeometry(0.13),
        new T.MeshBasicMaterial({ color: 0xffdc64 }),
      );
      root.add(ring, npc);
      scene.add(new T.HemisphereLight(0xe7faff, 0x5541cc, 1.5));
      const sun = new T.DirectionalLight(0xfff5cf, 3.3);
      sun.position.set(-4, 7, 2);
      scene.add(sun);
    } else {
      // Share geometry and materials with the active craft, never its flight transform.
      for (const part of ship.children) root.add(part.clone());
    }
    caption.textContent = map
      ? "DRAG TO ORBIT   /   PINCH OR SCROLL TO ZOOM"
      : "HANGAR   /   DRAG TO ROTATE";
    let yaw = map ? 0 : 0.6,
      pitch = map ? 0.16 : 0.5,
      zoom = 1,
      last = 0;
    const contacts = new Map<number, T.Vector2>();
    const change = (n: number) => (zoom = T.MathUtils.clamp(n, 0.55, 2));
    canvas.onwheel = (e) => {
      e.preventDefault();
      change(zoom * Math.exp(-e.deltaY * 0.001));
    };
    canvas.onpointerdown = (e) => {
      contacts.set(e.pointerId, new T.Vector2(e.clientX, e.clientY));
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove = (e) => {
      const p = contacts.get(e.pointerId);
      if (!p) return;
      const q = new T.Vector2(e.clientX, e.clientY),
        second = [...contacts.values()].find((k) => k !== p);
      if (second) {
        change(
          (zoom * q.distanceTo(second)) / Math.max(1, p.distanceTo(second)),
        );
        root.position.x += (q.x - p.x) * 0.01;
        root.position.y -= (q.y - p.y) * 0.01;
      } else if (e.shiftKey) {
        root.position.x += (q.x - p.x) * 0.02;
        root.position.y -= (q.y - p.y) * 0.02;
      } else {
        yaw += (q.x - p.x) * 0.009;
        pitch = T.MathUtils.clamp(pitch + (q.y - p.y) * 0.009, -1.45, 1.45);
      }
      p.copy(q);
    };
    canvas.onlostpointercapture = (e) => contacts.delete(e.pointerId);
    canvas.ondblclick = () => {
      zoom = 1;
      yaw = 0;
      pitch = 0.22;
      root.position.setScalar(0);
    };
    function tick(now: number) {
      animation = requestAnimationFrame(tick);
      if (now - last < 32 || !box.clientWidth || !box.clientHeight || !renderer)
        return;
      last = now;
      const w = box.clientWidth,
        h = box.clientHeight,
        r = Math.min(2, devicePixelRatio);
      if (
        canvas.width !== Math.floor(w * r) ||
        canvas.height !== Math.floor(h * r)
      )
        renderer.setSize(w * r, h * r, false);
      camera.aspect = w / h;
      camera.position.z = (map ? Math.max(11.8, 18 / camera.aspect) : 8) / zoom;
      camera.updateProjectionMatrix();
      root.rotation.set(pitch, yaw, 0);
      if (map && npc && ring) {
        const t = reduce ? 0 : now * 0.00045,
          j = Math.floor(t) % (route.length - 1);
        npc.position.lerpVectors(
          points[route[j]].position,
          points[route[j + 1]].position,
          t % 1,
        );
        ring.position.copy(points[selected % 9].position);
        points.forEach((m, i) => (m.rotation.y = t + i));
      }
      renderer.render(scene, camera);
      points.forEach((p, i) => {
        const v = p.getWorldPosition(new T.Vector3()).project(camera);
        marks[i].hidden = v.z > 1 || v.z < -1;
        marks[i].style.left = (0.5 + v.x * 0.5) * w + "px";
        marks[i].style.top = (0.5 - v.y * 0.5) * h + "px";
        marks[i].classList.toggle("sel", i === selected % 9);
      });
    }
    animation = requestAnimationFrame(tick);
    disposeScene = () => {
      if (map)
        scene.traverse((o) => {
          if (o instanceof T.Mesh || o instanceof T.Line) {
            o.geometry.dispose();
            o.material.dispose();
          }
        });
    };
  }
  let disposeScene = () => {};
  return {
    draw: (page: number, a: number) => {
      disposeScene();
      disposeScene = () => {};
      draw(page, a);
    },
    close: () => {
      stop();
      disposeScene();
      renderer?.dispose();
      renderer?.forceContextLoss();
    },
  };
}
