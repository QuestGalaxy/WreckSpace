import { evidence } from "./evidence.mjs";
import { readFileSync, writeFileSync } from "node:fs";
const rows = readFileSync(evidence + "results.jsonl", "utf8")
  .trim()
  .split("\n")
  .filter(Boolean)
  .map((l) => JSON.parse(l));
const all = rows.slice(2).flatMap((r) => r.frames);
const sections = {};
function stats(data) {
  const f = data.map((x) => x[1]).sort((a, b) => a - b);
  const duration = (data.at(-1)[0] - data[0][0] + data[0][1]) / 1000;
  const quantile = (q) => f[Math.ceil(q * f.length) - 1];
  return {
    seconds: +duration.toFixed(2),
    frames: f.length,
    medianMs: quantile(0.5),
    medianFPS: +(1000 / quantile(0.5)).toFixed(1),
    p95: quantile(0.95),
    over50: f.filter((x) => x > 50).length,
    max: f.at(-1),
    resolutions: [...new Set(data.map((x) => x[3]))],
    worst: data.reduce((a, b) => (a[1] >= b[1] ? a : b)),
  };
}
if (rows.length >= 2) {
  sections.cold = stats(rows[0].frames);
  sections.dense = stats(rows[1].frames);
}
if (all.length) {
  const start = all[0][0],
    end = all.at(-1)[0];
  sections.loop = stats(all);
  sections.first60 = stats(all.filter((x) => x[0] < start + 60000));
  sections.final60 = stats(all.filter((x) => x[0] > end - 60000));
}
const heap = rows.map((r) => ({
  stage: r.label,
  ms: r.frames.at(-1)[0],
  MiB: +(r.mem / 1048576).toFixed(2),
  cash: r.cash,
  load: r.cargo,
}));
console.table(sections);
console.table(heap);
writeFileSync(
  evidence + "metrics.json",
  JSON.stringify({ sections, heap }, null, 2),
);
