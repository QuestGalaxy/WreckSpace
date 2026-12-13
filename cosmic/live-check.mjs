import QR from "qrcode";
import decode from "jsqr";
import { PNG } from "pngjs";
import fs from "node:fs";
import assert from "node:assert/strict";
fs.mkdirSync("artifacts/v22/", {recursive: true});
const root = "artifacts/v22/",
  url = new URL(process.argv[2] || fs.readFileSync(root + "url.txt", "utf8"));
assert.equal(url.protocol, "https:");
for (const path of [
  "index.html",
  "titans.html",
  "flight.html",
  "prime.html",
  "honeycore.html",
  "sw.js",
  ...fs.readdirSync("public"),
  ...fs.readdirSync("dist/assets").map((x) => "assets/" + x),
]) {
  const res = await fetch(new URL(path === "index.html" ? "" : path, url), {
    redirect: "error",
  });
  assert.equal(res.status, 200);
  const file = Buffer.from(await res.arrayBuffer());
  console.log(path, res.status, file.length);
  assert.ok(file.equals(fs.readFileSync("dist/" + path)));
}
await QR.toFile(root + "phone.png", url.href, { width: 700, margin: 4 });
const png = PNG.sync.read(fs.readFileSync(root + "phone.png"));
assert.equal(decode(png.data, png.width, png.height).data, url.href);
fs.writeFileSync(root + "url.txt", url.href);
console.log("QR verified", url.href);
const honey = new URL("honeycore.html", url).href;
await QR.toFile(root + "honey-qr.png", honey, { width: 600, margin: 4 });
const quick = PNG.sync.read(fs.readFileSync(root + "honey-qr.png"));
assert.equal(decode(quick.data, quick.width, quick.height).data, honey);
console.log("QR verified", honey);
const titans = new URL("titans.html", url).href;
await QR.toFile(root + "titans-qr.png", titans, { width: 680, margin: 4 });
const code = PNG.sync.read(fs.readFileSync(root + "titans-qr.png"));
assert.equal(decode(code.data, code.width, code.height).data, titans);
console.log("QR verified", titans);
const prime = new URL("prime.html", url).href;
await QR.toFile(root + "prime-qr.png", prime, { width: 680, margin: 4 });
const q = PNG.sync.read(fs.readFileSync(root + "prime-qr.png"));
assert.equal(decode(q.data, q.width, q.height).data, prime);
console.log("QR verified", prime);
const duel=new URL("#titan",url).href
await QR.toFile(root+"titan.png",duel,{width:700,margin:4})
const raw=PNG.sync.read(fs.readFileSync(root+"titan.png"))
assert.equal(decode(raw.data,raw.width,raw.height).data,duel)
console.log('QR verified',duel)
const adventure = new URL("#adventure", url).href;
await QR.toFile(root+"adventure.png",adventure,{width:700,margin:4});
const adventureImage = PNG.sync.read(fs.readFileSync(root+"adventure.png"));
assert.equal(decode(adventureImage.data,adventureImage.width,adventureImage.height).data,adventure);
console.log("QR verified",adventure);
