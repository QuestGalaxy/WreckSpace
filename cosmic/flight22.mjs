import {webkit} from "playwright"
import assert from "node:assert/strict"
import fs from "node:fs"
const dir="artifacts/v22/"
fs.mkdirSync(dir,{recursive:true})
const b=await webkit.launch()
try{
const p=await b.newPage({viewport:{width:667,height:300},hasTouch:true,isMobile:true})
const err=[]
p.on('pageerror',e=>err.push(e.message))
const tap=s=>p.locator(s).first().tap({timeout:5000})
const save=()=>p.evaluate(()=>JSON.parse(localStorage.cosmic))
const start=async()=>{await p.reload();await p.waitForTimeout(1900);await tap("#story");await tap("#begin")}
await p.goto(process.env.URL||"http://localhost:4174/")
await p.evaluate(()=>{
  const steps=Array(10).fill(0);steps[0]=1
  localStorage.cosmic=JSON.stringify({story:{steps,cleared:0,selected:0,allies:0,pair:[0,0],perks:Array(10).fill(-1)}})
})
await start()
await p.waitForSelector("[data-mod]")
const offers=(await save()).story.offers[0]
assert.equal(new Set(offers).size,3)
await start()
await p.waitForSelector("[data-mod]")
assert.deepEqual((await save()).story.offers[0],offers)
await tap("[data-mod]")
await start()
assert.deepEqual((await save()).story.builds[0],[offers[0]])
await p.waitForTimeout(450)
assert.match(await p.locator("#missionLabel").innerText(),/4\/9/)
await tap("#pause")
await tap("#largePads")
await p.screenshot({path:dir+"mods-pause.png"})
await tap("#resume")
assert.ok((await save()).largePads)
assert.deepEqual(err,[])
console.log("Restored V19 checkpoint, stable offers, persistent build and controls",offers)
}finally{await b.close()}
