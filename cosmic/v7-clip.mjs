import {chromium} from "playwright";
const root="artifacts/v7/prime/";
const b=await chromium.launch({channel:"chrome",args:["--enable-gpu"]});
try{
const size={width:844,height:390};
const p=await b.newPage({viewport:size,isMobile:true,hasTouch:true,deviceScaleFactor:1.5,recordVideo:{dir:root+"clip",size}});
await p.goto(process.env.URL||"https://wreckspace-arcade.vercel.app/");
await p.waitForSelector("#fly");
await p.waitForTimeout(2750);
for(const id of ["fleet","next","next","next","confirm","fly"]){
 await p.locator("#"+id).tap();await p.waitForTimeout(id==="fly"?450:1000);
}
await p.close();await p.video().saveAs(root+"clip/menu.webm");
}finally{await b.close()}
