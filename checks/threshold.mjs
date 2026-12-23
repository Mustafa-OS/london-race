import {visit} from './visit.mjs'
import assert from 'node:assert/strict'
await visit(process.argv[2]||'landing',async({page,snap,press})=>{
 const wait=(f,arg)=>page.waitForFunction(f,arg,{timeout:30000})
 for(const [type,index] of [['steps',2],['arcade',0],['wall',7]]){
  await page.evaluate(async i=>{
   const g=window.__game,{world:w,player:p}=g
   const e=g.rail.entrances[i],[x,z]=e.exit
   w.update({x,z},{x:0,z:0})
   await w.settled()
   p.beginFoot(p.car.position.set(x,w.heightAt(x,z),z),e.angle)
   g.transport.update();g.rail.update()
  },index)
  await snap(type+'-before',460)
  await press('e')
  await page.locator('#departures button').first().click()
  const cross=()=>wait(()=>!!window.__game.rail.crossing)
  const at=t=>wait(t=>{
   const c=window.__game.rail.crossing
   return c?.distance>t*c?.length
  },t)
  await cross()
  await at(.12)
  await snap(type+'-entrance')
  if(type==='steps'){
   await page.keyboard.down('w');await at(.42);await page.keyboard.up('w')
   await snap('flight',290)
   await press('Escape')
   const d=await page.evaluate(()=>window.__game.rail.crossing.distance)
   await snap('hold',210)
   assert.equal(await page.evaluate(()=>window.__game.rail.crossing.distance),d)
   await press('Escape')
   await press('g')
  }
  await at(.66)
  await snap(type+'-in')
  await wait(()=>window.__game.rail.journey?.time>.92)
  await snap(type+'-hall')
  await press('x')
  await cross()
  await at(.26)
  await snap(type+'-out')
  await wait(()=>window.__game.state.screen==='drive')
  await snap(type+'-after',690)
  const result=await page.evaluate(i=>{
   const {player,rail}=window.__game,p=player.car.position,[x,z]=rail.entrances[i].exit
   return [player.walking,player.human.root.visible,Math.hypot(x-p.x,z-p.z)<.2]
  },index)
  assert.deepEqual(result,[true,true,true])
 }
})
