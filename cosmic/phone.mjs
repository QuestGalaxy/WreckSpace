import os from "node:os";
import http from "node:http";
import fs from "node:fs";
import qr from "qrcode";
import jsQR from "jsqr";
import { PNG } from "pngjs";
const ip = Object.entries(os.networkInterfaces())
  .filter(([k]) => /^en\d+$/.test(k) || /^eth/.test(k))
  .sort(([a], [b]) => a.localeCompare(b))
  .flatMap(([, v]) => v)
  .find(
    (a) =>
      a.family === "IPv4" &&
      /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address),
  )?.address;
if (!ip) throw Error("Wi-Fi ağına bağlanın");
const files = new Map([
  ["/", "index.html"],
  ["/honeycore.html", "honeycore.html"],
  ["/titans.html", "titans.html"],
  ["/prime.html", "prime.html"],
  ["/flight.html", "flight.html"],
  ...[
    "game.webmanifest",
    "fonts.txt",
    "icon-180.png",
    "icon-192.png",
    "icon-512.png",
    "sw.js",
  ].map((f) => ["/" + f, f]),
  ...fs
    .readdirSync("dist/assets")
    .filter((f) => /\.(css|js|woff2|woff)$/.test(f))
    .map((f) => ["/assets/" + f, "assets/" + f]),
]);
const server = http.createServer((req, res) => {
  const f = files.get(req.url.split("?")[0]);
  if (!f || !["GET", "HEAD"].includes(req.method))
    return res.writeHead(404).end();
  res.setHeader(
    "Content-Type",
    f.endsWith(".png")
      ? "image/png"
      : f.endsWith(".webmanifest")
        ? "application/manifest+json"
        : f.endsWith(".html")
          ? "text/html;charset=utf-8"
          : f.endsWith(".woff2")
            ? "font/woff2"
            : f.endsWith(".woff")
              ? "font/woff"
              : f.endsWith(".css")
                ? "text/css"
                : "application/javascript",
  );
  res.setHeader("Cache-Control", "no-store");
  fs.createReadStream("dist/" + f).pipe(res);
});
let port = 4188;
server.on("error", (e) => {
  if (e.code === "EADDRINUSE") server.listen(++port, ip);
  else throw e;
});
server.once("listening", async () => {
  const url = "http://" + ip + ":" + port + "/";
  for (const [path, f] of files) {
    const res = await fetch(url + path.slice(1));
    if (
      !res.ok ||
      !fs.readFileSync("dist/" + f).equals(Buffer.from(await res.arrayBuffer()))
    )
      throw Error(f);
  }
  fs.mkdirSync("artifacts", { recursive: true });
  await qr.toFile("artifacts/phone.png", url, { width: 420 });
  const { data, width, height } = PNG.sync.read(
    fs.readFileSync("artifacts/phone.png"),
  );
  if (jsQR(new Uint8ClampedArray(data), width, height)?.data !== url)
    throw Error("QR");
  fs.writeFileSync("artifacts/url.txt", url);
  console.log(url, await qr.toString(url, { type: "terminal", small: true }));
});
server.listen(port, ip);
