import fs from "node:fs";
process.chdir("artifacts/v40");
fs.renameSync("dist/genesis.html", "dist/index.html");
const manifest = JSON.parse(fs.readFileSync("dist/game.webmanifest", "utf8"));
fs.writeFileSync(
  "dist/game.webmanifest",
  JSON.stringify({
    ...manifest,
    name: "WreckSpace Universe",
    short_name: "Universe",
    start_url: "/?resume=1",
  }),
);
await import("./pwa.mjs");
