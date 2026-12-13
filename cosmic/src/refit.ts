import { tune, type Hangar } from "./expedition";
import { fleet } from "./fleet";
import { note } from "./audio";
import { chapters } from "./chapters";
export function refit(
  account: { cash: number; hangar?: Hangar },
  id: number,
  owned: boolean,
  save: () => void,
) {
  const d = document.querySelector<HTMLDialogElement>("#refit")!;
  const h = (account.hangar ??= {});
  const names = ["Engine", "Cannon", "Armor", "Reactor"];
  const labels = [
    "+8% handling",
    "+9% fire rate",
    "−9% damage",
    "+15% power damage",
  ];
  function render() {
    const levels = h.mods?.[id] ?? [0, 0, 0, 0];
    d.innerHTML = `<header><strong>${fleet[id][0]} · Refit</strong><span>⬡ ${account.cash}</span><form method="dialog"><button aria-label="Close">×</button></form></header>
 <p>${owned ? "Permanent upgrades for this ship" : "Unlock this ship to upgrade"} · ${fleet[id][2]}</p>
 <section>${names
   .map((n, i) => {
     const l = levels[i],
       cost = (l + 1) * 250;
     return `<button data-fit="${i}" ${!owned || l >= 3 || cost > account.cash ? "disabled" : ""}><b>${n}　${l}/3</b><small>${labels[i]} / level</small><strong>${l >= 3 ? "MAX" : "⬡ " + cost}</strong></button>`;
   })
   .join(
     "",
   )}</section><p>Daily · Win a story battle　${h.day === Math.floor(Date.now() / 86400000) ? "✓ Paid" : "+180 ⬡"}</p>
 <h3>Story leaderboard · This device</h3>
 ${h.records?.map((r, i) => `<div>${i + 1}　${chapters[r.id][1]} · ${fleet[r.model][0]} <b>${Number(r.points)} pts</b></div>`).join("") || "Finish a chapter to set your first score."}`;
  }
  render();
  d.onclick = (e) => {
    const b = (e.target as Element).closest<HTMLElement>("[data-fit]");
    if (!b || !owned) return;
    const k = Number(b.dataset.fit);
    account.cash = tune(h, id, k, account.cash);
    save();
    note(460, 980, 0.24);
    render();
    d.querySelector<HTMLElement>('[data-fit="' + k + '"]')?.focus();
  };
  d.showModal();
}
