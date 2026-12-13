import "./atlas.css";
import { claim, craft, contracts } from "./career";
import { jobs, rank, reward, systems, count, type Pilot } from "./voyage";
import { el } from "./input";
import { modules, upgrade } from "./arcade";
import { note } from "./audio";
import type { Game } from "./game";
export type Account = { pilot: Pilot; cash: number; levels: number[] };
const panels = ["Galaxy", "Missions", "Pilot", "Workshop", "Daily"];
export class Atlas {
  page = 0;
  active = 0;
  box = el("atlas") as HTMLDialogElement;
  constructor(
    private a: Account,
    private save: () => void,
    private game: () => Game,
    private jump: (n: number) => void,
    private resume: () => void,
  ) {
    this.box.innerHTML = `<header><nav>${panels.map((p, i) => '<button data-tab="' + i + '">' + p + "</button>").join("")}</nav><span id="credits"></span><button aria-label="Close" id="exitAtlas">×</button></header><section id="panel"></section>`;
    this.box.onclose = () => this.resume();
    this.box.onclick = (e) => {
      const b = (e.target as Element).closest("button");
      if (!b) return;
      const d = b.dataset;
      if (b.id === "exitAtlas") {
        this.box.close();
        return;
      }
      if (b.id === "go") {
        this.box.close();
        this.jump(this.active);
        return;
      }
      if (d.daily !== undefined) {
        this.a.cash += claim(this.a.pilot, +d.daily);
        this.save();
      }
      if (d.forge !== undefined && craft(this.a.pilot)) {
        this.save();
        note(530, 1500, 0.5);
      }
      if (d.chart !== undefined) {
        this.active = +d.chart;
        this.page = 0;
      }
      if (d.tab !== undefined) {
        this.page = +d.tab;
        el("panel").scrollTop = 0;
      }
      if (d.node !== undefined) this.active = +d.node;
      if (d.track !== undefined) {
        this.a.pilot.tracked = +d.track;
        this.active = jobs[+d.track][4];
        this.page = 0;
        this.save();
      }
      if (d.claim !== undefined) {
        const n = reward(this.a.pilot, +d.claim);
        if (n) {
          this.a.cash += n;
          this.save();
          note(520, 1390, 0.4);
        }
      }
      if (d.buy !== undefined) {
        this.a.cash = upgrade(this.a.levels, this.a.cash, +d.buy);
        this.save();
        note(380, 850);
      }
      this.render();
      if (d.node !== undefined)
        el("node" + this.active).focus({ preventScroll: true });
    };
  }
  show(page = 0) {
    this.page = page;
    const g = this.game();
    this.active = g.voyage.free ? g.voyage.sector : g.zone;
    this.render();
    this.box.showModal();
  }
  render() {
    const p = this.a.pilot,
      g = this.game();
    this.box
      .querySelectorAll("nav button")
      .forEach((b, i) =>
        b.setAttribute("aria-pressed", String(i === this.page)),
      );
    el("credits").textContent = "⬡ " + this.a.cash.toLocaleString("en-US");
    const area = el("panel"),
      scroll = area.scrollTop;
    if (this.page === 4) {
      area.innerHTML = contracts(p);
    } else if (this.page === 0) {
      const outer = this.active >= 6;
      const [title, kind, ore, text] = systems[this.active];
      area.innerHTML = `<div class="galaxy">
 <button class="chart" data-chart="${outer ? 0 : 6}">${outer ? "‹ Inner system" : "Outer system ›"}</button>
 <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M17 36L42 20L67 39L84 72L55 63L33 74L17 36M42 20L33 74M55 63L67 39"/></svg>
 ${systems.map(([name, , , , x, y], i) => ((i === 12 ? this.active !== 12 : i >= 6 !== outer) ? "" : `<button id="node${i}" style="left:${x}%;top:${y}%" class="node" data-node="${i}" aria-pressed="${this.active === i}"><i></i><span>${p.visited & (1 << i) ? "✓ " : ""}${name}</span></button>`)).join("")}
 </div><article><small>FREE FLIGHT · ${count(p.visited)}/13</small><h2>${title}</h2><strong>${kind} · ${ore}</strong><p>${text}</p><button id="go">Fly here  ›</button></article>`;
    } else if (this.page === 1) {
      area.innerHTML =
        '<div class="missions">' +
        jobs
          .map(([name, hint, target, bonus, node], i) => {
            const done = !!(p.claimed & (1 << i)),
              ready = p.progress[i] >= target;
            return `<div class="contract"><small>${systems[node][0]} &nbsp; • &nbsp; ${p.progress[i]}/${target}</small><h3>${name}</h3><p>${hint}</p><progress max="${target}" value="${p.progress[i]}"></progress><button ${done ? "disabled" : ready ? 'data-claim="' + i + '"' : 'data-track="' + i + '"'}>${done ? "✓ Claimed" : ready ? "Claim reward" : p.tracked === i ? "Open route" : "Track"} &nbsp; ⬡ ${bonus}</button></div>`;
          })
          .join("") +
        "</div>";
    } else if (this.page === 2) {
      area.innerHTML = `<div class="record"><article><small>PILOT LEVEL</small><h2>✦ ${rank(p)}</h2><strong>${count(p.claimed)} / 8 missions</strong><p>${rank(p) >= 2 ? "Comet available in the hangar" : "Claim two mission rewards to unlock a ship."}</p></article><div class="list">${[
        "First medal",
        "Master miner",
        "Explorer",
        "Fleet captain",
      ]
        .map((s, i) => {
          const won = [
            p.claimed !== 0,
            !!(p.claimed & (1 << 4)),
            count(p.visited) >= 6,
            p.claimed === 255,
          ][i];
          return (
            '<p class="' +
            (won ? "won" : "") +
            '">' +
            (won ? "✦ " : "◇ ") +
            s +
            "<small>" +
            ["Claim one reward", "Earn the Big Break reward", "Visit 6 sectors", "Claim 8 rewards"][
              i
            ] +
            "</small></p>"
          );
        })
        .join("")}</div></div>`;
      area.innerHTML += `<div class="record"><article><small>COLLECTION · ${count(p.album)} / 4</small><h3>${p.cargo} cubes · ${p.trips} sales</h3><p>${["Amber", "Amethyst", "Prism", "Nova"].map((m, j) => (p.album & (1 << j) ? "◆ " + m : "◇ " + m)).join(" · ")}</p><p>${rank(p) === 50 ? "Max level" : ((p.xp + 50 * count(p.claimed)) % 100) + " / 100 XP · 1 XP per cube"}</p></article><article><small>SECRET ROUTE</small><h3>Solara</h3><p>Visit 8 sectors · ${Math.min(8, count(p.visited))}/8</p><button data-chart="12" ${count(p.visited) < 8 ? "disabled" : ""}>Open route</button></article></div>`;
    } else {
      area.innerHTML =
        '<div class="upgrades">' +
        modules
          .map((m, i) => {
            const n = this.a.levels[i],
              price = m.cost * (n + 1);
            return `<article><small>LEVEL ${n}/3</small><h3>${m.name}</h3><p>${m.description}</p><progress value="${n}" max="3"></progress><button data-buy="${i}" ${n === 3 || price > this.a.cash ? "disabled" : ""}>${n === 3 ? "Complete" : "Upgrade ⬡ " + price}</button></article>`;
          })
          .join("") +
        '</div><div class="rates">Cargo ' +
        g.hold.items.length +
        "/80 &nbsp; • &nbsp; Amber 12 &nbsp; • &nbsp; Prism 25 &nbsp; • &nbsp; Amethyst 34 &nbsp; • &nbsp; Nova 180</div>";
    }
    if (this.page === 3)
      area.innerHTML += `<div class="contract"><small>CORE FORGE · ${p.forged} ready</small><p>Sell Prism, Amethyst and Nova. Spend 5 shards to craft a core for the final two ships.</p><button data-forge ${p.oreBank < 5 ? "disabled" : ""}>Craft · ${p.oreBank}/5 shards</button></div>`;
    area.scrollTop = this.page === 0 ? 0 : scroll;
  }
}
