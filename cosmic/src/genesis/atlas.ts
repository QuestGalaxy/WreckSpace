import { Vector3 as V } from "three";
import {
  systems,
  factions,
  order,
  species,
  eventStatus,
  price,
  nearest,
} from "./galaxy";
import type { Flight } from "./sim";
import { names } from "./world";
import { rng } from "../vox";

type Button = (
  id: string,
  label: string,
  primary?: boolean,
  disabled?: boolean,
) => string;
export function range(d: number) {
  return d < 1000 ? Math.round(d) + " m" : (d / 1000).toFixed(1) + " km";
}
export function chart(
  f: Flight,
  selected: number,
  angle: number,
  button: Button,
) {
  const g = f.s.galaxy,
    s = systems[selected],
    here = f.localPort,
    random = rng(445);
  const project = (p: V) => {
    const a = p.x * Math.cos(angle) - p.z * Math.sin(angle),
      b = p.z * Math.cos(angle) + p.x * Math.sin(angle);
    const k = 1 / (1 + b / 44000);
    return [240 + 0.023 * a * k, 166 + (0.012 * b - 0.006 * p.y) * k, k];
  };
  const [x, y] = project(f.p),
    [dx, dy] = project(s.p);
  let svg = '<svg viewBox="0 0 480 316" aria-label="Aurora star chart">';
  for (let j = 0; j < 215; j++)
    svg +=
      '<circle fill="#cdfaff" opacity="' +
      (0.16 + random() * 0.6) +
      '" cx="' +
      random() * 480 +
      '" cy="' +
      random() * 316 +
      '" r="' +
      (0.25 + random() * 0.72) +
      '"/>';
  for (let j = 1; j <= 4; j++)
    svg +=
      '<ellipse cx="240" cy="153" rx="' +
      j * 51 +
      '" ry="' +
      j * 32 +
      '" fill="none" stroke="#90bcff32" stroke-dasharray="3 3"/>';
  svg +=
    '<path stroke="#ffdc78" stroke-dasharray="4 4" d="M' +
    x +
    " " +
    y +
    "L" +
    dx +
    " " +
    dy +
    '"/>';
  for (const [i, r] of systems.entries()) {
    const [u, v, k] = project(r.p);
    const fill = r.color;
    const label = i === 7 ? "Abyss" : r.name.split(" ")[0];
    const r0 = (5 + ((i * 7) % 5)) * k;
    const off =
      i === 2
        ? 24
        : i === 0 || i === 5 || i === 7 || i === 6 || i === 3
          ? 23
          : -15;
    svg +=
      '<g data-act="pick' +
      i +
      '" tabindex="0" role="button" aria-label="' +
      r.name +
      '" transform="translate(' +
      u +
      " " +
      v +
      ')"><circle r="22" fill="transparent"/><circle r="' +
      (r0 + 3) +
      '" fill="' +
      fill +
      '" opacity=".13"/><circle r="' +
      r0 +
      '" fill="' +
      fill +
      '"/><path fill="#11183870" d="M-' +
      r0 +
      " 0 Q0 4 " +
      r0 +
      " 0 A" +
      r0 +
      " " +
      r0 +
      " 0 0 1 -" +
      r0 +
      ' 0"/>' +
      (selected === i
        ? '<circle r="14" fill="none" stroke="#ffe184" stroke-width="1.6"/>'
        : "") +
      '<text y="' +
      off +
      '" text-anchor="middle" fill="' +
      (selected === i ? "#ffdf79" : "white") +
      '">' +
      label +
      ((g.visitedMask >> i) & 1 ? " ✓" : "") +
      "</text></g>";
  }
  if (x > 0 && x < 480 && y > 0 && y < 316)
    svg +=
      '<path pointer-events="none" fill="white" stroke="#035890" d="M' +
      x +
      " " +
      y +
      'l-5 7 5-17 5 17Z"/>';
  const ev = eventStatus(f, selected);
  const eta = range(f.p.distanceTo(s.p));
  return (
    '<div class="stargrid"><div class="orbit">' +
    svg +
    '</svg><div class="axes">' +
    button("west", "↶") +
    button("east", "↷") +
    '</div></div><div class="course"><small>' +
    factions[s.faction] +
    '</small><h2 style="color:' +
    s.color +
    '">' +
    s.name +
    '</h2><div class="facts">' +
    eta +
    " &nbsp; · &nbsp; " +
    species[selected] +
    "</div><p>" +
    ev.name +
    " · " +
    ev.left +
    "s<br>" +
    (ev.paid ? "Survey collected" : "Fly through the cube ring for 8 credits") +
    '</p><div class="split">' +
    button("prev", "‹ Previous") +
    button("next", "Next ›") +
    '</div><div class="split">' +
    button("course", "Fly there") +
    button("jump", "Jump", true, !!f.s.fault) +
    "</div>" +
    (selected === 9
      ? button("crown", "Descend to Crown Valley", false, !!f.s.fault)
      : "") +
    (here === selected ? button("market", "Local exchange  ›") : "") +
    "</div></div>"
  );
}
export function market(f: Flight, button: Button) {
  const i = f.localPort,
    g = f.s.galaxy,
    s = systems[i],
    deal = order(f, i),
    n = s.ore,
    c = price(f, i),
    cost = (g.rank[i] + 1) * 12;
  return (
    "<p>" +
    factions[s.faction] +
    " · Rep " +
    g.reputation[s.faction] +
    " · " +
    g.credits +
    " credits<br>" +
    names[n] +
    " in hold · " +
    f.s.cargo[n] +
    '</p><div class="split">' +
    button("sell", "Sell one · +" + c, true, !f.s.cargo[n]) +
    button(
      "buy",
      "Buy one · 11",
      false,
      g.credits < 11 || f.s.cargo.reduce((a, b) => a + b) >= f.capacity,
    ) +
    button(
      "deliver",
      "Deliver 3 " + names[deal.ore] + " · +" + deal.reward,
      false,
      f.s.cargo[deal.ore] < 3,
    ) +
    "</div>" +
    (i > 0 && i < 9
      ? "<p>Outpost " +
        g.rank[i] +
        "/3 · Expand the settlement to improve local prices.</p>" +
        button(
          "expand",
          g.rank[i] === 3 ? "Fully expanded" : "Build tower · " + cost,
          false,
          g.rank[i] >= 3 || g.credits < cost,
        )
      : "")
  );
}
export function initial(f: Flight) {
  return f.s.galaxy.dest < 0 ? nearest(f.p) : f.s.galaxy.dest;
}
