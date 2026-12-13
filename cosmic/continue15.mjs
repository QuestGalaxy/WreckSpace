import fs from "node:fs";
import {chromium,webkit} from "playwright"
import assert from "node:assert/strict"
fs.mkdirSync("artifacts/v17/", {recursive: true});
const base='artifacts/v17/'
const b=process.env.WK?await webkit.launch():await chromium.launch({channel:"chrome",args:["--enable-gpu"]})
try{
const p=await b.newPage({viewport:{width:667,height:375},isMobile:true,hasTouch:true})
let errors=[]
p.on("pageerror",e=>{console.log(e);errors.push(e.message)})
const tap=s=>p.locator(s).first().tap({timeout:4000}),wait=t=>p.waitForTimeout(t),snap=n=>p.screenshot({path:base+(process.env.WK?"wk":"chrome")+n+".png"})
const url=process.env.URL||'http://localhost:4174/'
await p.goto(url);await wait(1900);await tap('#fly');await wait(1000);await tap('#classicWeapon');await wait(250);await snap("classic")
assert.match(await p.locator('#classicWeapon').innerText(),/Heavy/)
await p.reload();await wait(1750);await tap('#story');await snap('book');await tap('#begin');await wait(400);await tap('#skipScene')
await wait(350);await tap('#weapon')
const cash=await p.evaluate(()=>JSON.parse(localStorage.cosmic).cash)
await p.keyboard.down("Space")
await p.waitForFunction(()=>JSON.parse(localStorage.cosmic).story.nodes[0]===1,null,{timeout:20000})
await p.keyboard.up("Space");await wait(220);await snap('reward')
await p.reload();await wait(1900);await tap('#story');await snap("resume")
assert.match(await p.locator("#begin").innerText(),/Resume/)
await tap('#begin');await wait(400)
assert.match(await p.locator('#missionLabel').innerText(),/2\/9/)
assert.equal(await p.evaluate(()=>JSON.parse(localStorage.cosmic).cash),cash+36)
await snap("resumed");await tap('#pause');await tap('#reset');await wait(650)
assert.match(await p.locator('#missionLabel').innerText(),/2\/9/)
assert.equal(await p.evaluate(()=>JSON.parse(localStorage.cosmic).cash),cash+36)
console.log("classic weapon, checkpoint 2/9 after reload and restart, +36 once, no errors",errors)
assert.deepEqual(errors,[])
}finally{await b.close()}
