import fs from "node:fs";
import { createHash } from "node:crypto";
fs.copyFileSync("dist/index.html", "dist/flight.html");
fs.copyFileSync("dist/index.html", "dist/honeycore.html");
fs.copyFileSync("dist/index.html", "dist/titans.html");
fs.copyFileSync("dist/index.html", "dist/prime.html");
const paths = [
  "/",
  ...fs
    .readdirSync("dist", { recursive: true })
    .filter(
      (x) =>
        fs.statSync("dist/" + x).isFile() &&
        !["sw.js", "index.html"].includes(x),
    )
    .map((x) => "/" + x),
];
const hash = createHash("sha256");
for (const p of paths)
  hash
    .update(p)
    .update(fs.readFileSync(p === "/" ? "dist/index.html" : "dist" + p));
const version = "wreckspace-" + hash.digest("hex").slice(0, 16);
fs.writeFileSync(
  "dist/sw.js",
  `
const version=${JSON.stringify(version)}, paths=${JSON.stringify(paths)};
self.addEventListener('install',event=>event.waitUntil(caches.open(version).then(cache=>cache.addAll(paths.map(p=>new Request(p,{cache:"reload"}))))));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('wreckspace-')&&k!==version)await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const r=event.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==location.origin)return;
 const p=u.pathname==='/index.html'?'/':u.pathname;
 if(!paths.includes(p))return;
 event.respondWith(caches.open(version).then(async cache=>(await cache.match(p))||fetch(r)));
});
`,
);
