// A window awaiting a device must not block a second driver in the lobby.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.connectOverCDP('http://127.0.0.1:9222',{timeout:9000})
const context=await browser.newContext({viewport:{width:1280,height:720}})
try{
 const url='http://127.0.0.1:5266'
 await context.route('**/*',route=>new URL(route.request().url()).origin===url?route.continue():route.abort())
 const p=await context.newPage()
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
  navigator.gpu.requestAdapter=()=>{
   window.waited=true
   return new Promise(resolve=>{window.release=()=>resolve(null)})
  }
 })
 await p.goto(url)
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:35000})
 assert.deepEqual(await p.evaluate(()=>[window.waited,window.__game.backend,document.querySelectorAll('#game').length]),[true,'webgl2',1])
 await p.evaluate(()=>window.release())
 await p.click('#quickPlay')
 await p.waitForSelector('#skipFlight',{timeout:35000})
 await p.click('#skipFlight')
 await p.waitForFunction(()=>window.__game.race.elapsed>0)
 await p.keyboard.down('w')
 await p.waitForFunction(()=>window.__game.player.car.speed>3)
 assert.deepEqual(errors,[])
 console.log('WebGL 2 boot, late adapter, flyover skip and acceleration passed')
}finally{await context.close();await browser.close()}
