import type { Pilot } from "./voyage";
import type { Ore } from "./economy";
export function resetCalendar(p: Pilot, now = Date.now()) {
  const day = Math.floor(now / 86400000),
    week = Math.floor((day + 3) / 7);
  if (day > p.day) {
    p.day = day;
    p.daily = 0;
  }
  if (week > p.week) {
    p.week = week;
    p.weekly = 0;
  }
}
export function claim(p: Pilot, id: number, now = Date.now()) {
  resetCalendar(p, now);
  if (id === 0 && p.gift < p.day) {
    p.gift = p.day;
    return 150;
  }
  if (id === 1 && p.daily >= 20) {
    p.daily = -1;
    p.xp += 40;
    return 300;
  }
  if (id === 2 && p.weekly >= 5) {
    p.weekly = -1;
    p.xp += 180;
    return 1200;
  }
  return 0;
}
export const price = [0, 0, 0, 0, 850, 1300, 1700, 2400, 3200, 4800];
export function craft(p: Pilot) {
  if (p.oreBank < 5) return false;
  p.oreBank -= 5;
  p.forged++;
  return true;
}
export function purchase(p: Pilot, index: number, cash: number) {
  const n = price[index];
  if (!n || p.owned & (1 << index) || cash < n || (index >= 8 && !p.forged))
    return cash;
  if (index >= 8) p.forged--;
  p.owned |= 1 << index;
  return cash - n;
}
export function settle(
  p: Pilot,
  items: Ore[],
  broken: number,
  now = Date.now(),
) {
  resetCalendar(p, now);
  p.trips++;
  p.cargo += items.length;
  if (p.daily >= 0) p.daily += items.length;
  if (p.weekly >= 0 && items.length >= 10) p.weekly++;
  p.xp += items.length + Math.min(30, broken * 10);
  for (const m of items) {
    p.album |= 1 << ["amber", "pink", "aqua", "nova"].indexOf(m);
    if (m !== "amber") p.oreBank++;
  }
}
export function contracts(p: Pilot) {
  resetCalendar(p);
  return (
    '<div class="missions">' +
    [
      [
        "Daily gift",
        "Free credits every day",
        p.gift === p.day ? -1 : 1,
        1,
        150,
      ],
      ["Daily delivery", "Sell 20 cubes", p.daily, 20, 300],
      ["Weekly run", "Sell 10+ cubes on 5 trips", p.weekly, 5, 1200],
    ]
      .map(
        ([title, text, n, total, value], i) =>
          '<div class="contract"><small>' +
          title +
          "</small><h3>" +
          text +
          "</h3><p>" +
          (+n < 0 ? "Complete" : Math.min(+n, +total) + " / " + total) +
          '</p><button data-daily="' +
          i +
          '" ' +
          (+n < +total ? "disabled" : "") +
          ">" +
          (+n < 0 ? "✓ Claimed" : "Claim · ⬡ " + value) +
          "</button></div>",
      )
      .join("") +
    "</div>"
  );
}
