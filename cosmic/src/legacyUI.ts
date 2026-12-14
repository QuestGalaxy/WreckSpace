import type { Colony } from "./colony";
import {
  classes,
  stage,
  level,
  rarities,
  dyes,
  effects,
  slots,
  relicName,
  equipped,
  factions,
  requirements,
  phases,
  assemble,
  forge,
  salvage,
  district,
} from "./legacy";
import { festivals } from "./odyssey";
type Button = (
  action: string,
  text: string,
  disabled?: boolean,
  style?: string,
) => string;
export const districtNames = [
  "Freight depot",
  "Foundry",
  "Gardens",
  "Observatory",
];
const benefits = [
  "+5 cargo",
  "Extra iron per 8 cubes",
  "Shield regeneration",
  "Extra crystal on survey",
];
const rewards = [
  "Stronger barrier",
  "More ore per delivery",
  "Stronger tractor",
  "Faster launcher",
  "Larger fractures",
];
export function page35(c: Colony, page: number, b: Button) {
  const l = c.legacy;
  const title =
    '<div class="status35"><div><small>LEVEL ' +
    level(c) +
    " · " +
    l.xp +
    " XP</small><h2>" +
    classes[stage(c)] +
    "</h2></div>" +
    b("page-5", "◆ Loot · " + l.relics.length, false, page === 5 ? "sel" : "") +
    b(
      "page-6",
      "Cosmic Ark · " + l.ark + "/5",
      false,
      page === 6 ? "sel" : "",
    ) +
    b("page-7", "City", false, page === 7 ? "sel" : "") +
    "</div>";
  if (page === 0 || page === 1 || page === 2 || page === 3 || page === 4)
    return title;
  if (page === 5) {
    return (
      title +
      "<p>" +
      l.shards +
      ' shards · Empty slots auto-equip. At 24 items the weakest spare is recycled.</p><div class="bay">' +
      (l.relics.length
        ? l.relics
            .map((r) => {
              const on = l.loadout.includes(r.id),
                delta = r.value - (equipped(c, r.slot)?.value ?? 0);
              return (
                '<article draggable="true" data-item="' +
                r.id +
                '" data-rank="' +
                r.rank +
                '" data-slot="' +
                r.slot +
                '" class="relic" style="--dye:' +
                dyes[r.rank] +
                '"><small>' +
                rarities[r.rank].toUpperCase() +
                " / " +
                slots[r.slot] +
                "</small><h2>" +
                relicName(r) +
                "</h2><p>+" +
                r.value +
                "% " +
                effects[r.slot] +
                (on
                  ? ""
                  : " · " + (delta > 0 ? "+" : "") + delta + " vs fitted") +
                (r.rank >= 4 && r.slot === 0 ? " · Explosive fifth shot" : "") +
                "</p>" +
                b("fit-" + r.id, on ? "Equipped" : "Equip", on, "sel") +
                b(
                  "forge-" + r.id,
                  r.value === 49 ? "Max" : "Tune · " + (6 + r.rank),
                  r.value >= 49 || l.shards < 6 + r.rank,
                ) +
                b(
                  "favorite-" + r.id,
                  l.favorites.includes(r.id) ? "★ Locked" : "☆ Lock",
                ) +
                (on || l.favorites.includes(r.id)
                  ? ""
                  : b("scrap-" + r.id, "Recycle +" + (r.rank + 1))) +
                "</article>"
              );
            })
            .join("")
        : "<article>Break the first glowing core to recover your drill.</article>") +
      "</div>"
    );
  }
  if (page === 6) {
    const req = requirements(c);
    return (
      title +
      '<div class="bay"><article><small>THE COSMIC ARK</small><h2>' +
      (phases[l.ark] ?? "Flagship online") +
      "</h2><p>Survey wrecks and vaults in separate systems. Collect legendary cores from guardians and vaults. Rescue engineers at signals and events.</p>" +
      (l.ark === 5
        ? b("page-1", "Warp to the frontier ›", false, "go")
        : b(
            "assemble",
            "Build · " + req[5][2] + " iron",
            req.some(([, x, n]) => x < n),
            "go",
          )) +
      "</article><article>" +
      req
        .slice(0, l.ark === 5 ? 5 : 6)
        .filter(([, , n]) => n > 0)
        .map(
          ([s, x, n]) =>
            '<div class="meter">' +
            s +
            '<progress aria-label="' +
            s +
            '" value="' +
            Math.min(x, n) +
            '" max="' +
            n +
            '"></progress>' +
            x +
            "/" +
            n +
            "</div>",
        )
        .join("") +
      "</article></div><p>Visit Haven to see construction. The completed Ark follows your ship and can unload cargo in deep space.</p>"
    );
  }
  if (page === 7) {
    return (
      title +
      "<p>Build after Haven Lv 2 · " +
      c.bank[1] +
      ' gold in storage</p><div class="bay">' +
      districtNames
        .map(
          (name, i) =>
            "<article><b>" +
            name +
            " · " +
            l.districts[i] +
            "/3</b><p>" +
            benefits[i] +
            "</p>" +
            b(
              "district-" + i,
              l.districts[i] === 3
                ? "Complete"
                : "Expand · " + (10 + 15 * l.districts[i]) + " gold",
              c.level < 2 ||
                l.districts[i] === 3 ||
                c.bank[1] < 10 + 15 * l.districts[i],
            ) +
            "</article>",
        )
        .join("") +
      "</div>"
    );
  }
  if (page === 8) {
    return (
      '<h2>Alliances</h2><p>Earn standing through discoveries or send supplies. At 5 standing each faction shares technology.</p><div class="bay">' +
      factions
        .map(
          (n, i) =>
            "<article><b>" +
            n +
            " · " +
            l.rep[i] +
            "</b><p>" +
            rewards[i] +
            "</p>" +
            b(
              "aid-" + i,
              l.rep[i] >= 5 ? "Allied" : "Supply · 15 gold",
              c.bank[1] < 15 || l.rep[i] >= 5,
            ) +
            "</article>",
        )
        .join("") +
      '</div><h2>Field log</h2><div class="stock">' +
      festivals
        .map(
          (n, i) =>
            "<span>" + (l.finished.includes(i) ? "★ " : "◇ ") + n + "</span>",
        )
        .join("") +
      "</div>"
    );
  }
  return "";
}
export function act35(c: Colony, k: string, i: number) {
  const l = c.legacy;
  if (k === "favorite" && l.relics.some((r) => r.id === i))
    l.favorites = l.favorites.includes(i)
      ? l.favorites.filter((x) => x !== i)
      : [...l.favorites, i];
  if (k === "fit") {
    const r = l.relics.find((x) => x.id === i);
    if (r) l.loadout[r.slot] = r.id;
  }
  if (k === "forge") forge(c, i);
  if (k === "scrap") salvage(c, i);
  if (k === "aid" && l.rep[i] < 5 && c.bank[1] >= 15) {
    l.rep[i]++;
    c.bank[1] -= 15;
  }
  if (k === "camera") l.cockpit = !l.cockpit;
  if (k === "assist") l.assist = !l.assist;
  if (k === "profile") l.profile = (l.profile + 1) % 4;
  if (k === "assemble") return assemble(c);
  if (k === "district") return district(c, i);
  return false;
}
