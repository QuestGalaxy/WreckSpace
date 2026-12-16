import fs from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { PNG } from "pngjs";
import jsQR from "jsqr";
const base = fs.readFileSync("artifacts/url.txt", "utf8");
const code = PNG.sync.read(fs.readFileSync("artifacts/phone.png"));
const address = jsQR(
  new Uint8ClampedArray(code.data),
  code.width,
  code.height,
).data;
assert.equal(base, address);
console.log("QR decoded", address);
for (const file of [
  "index.html",
  ...fs.readdirSync("dist/assets").map((f) => "assets/" + f),
]) {
  const res = await fetch(base + (file === "index.html" ? "" : file));
  const body = Buffer.from(await res.arrayBuffer());
  assert.equal(res.status, 200);
  assert.ok(body.equals(fs.readFileSync("dist/" + file)));
  assert.doesNotMatch(
    body.toString("utf8"),
    /\.codex-attachments|100031937[689]\.png|startAt:/,
  );
  console.log(
    file,
    res.status,
    body.length,
    createHash("sha256").update(body).digest("hex"),
  );
}
for (const u of [
  "src/game.ts",
  "package.json",
  ".env",
  "artifacts/phone.png",
  "@vite/client",
  "assets/",
  "node_modules/three/package.json",
  ".git/config",
]) {
  const res = await fetch(base + u);
  assert.equal(res.status, 404);
  console.log(u, res.status);
}
assert.equal((await fetch(base, { method: "POST" })).status, 404);
