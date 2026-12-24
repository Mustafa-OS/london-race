import assert from 'node:assert/strict'
import {inspect} from './paddock.mjs'
await inspect(process.argv[2]??'contact',async(page,shot)=>{
 await page.click('#competition')
 await page.click('#launch')
 await page.waitForFunction(()=>window.__game.state.screen==='drive'&&window.__game.race.elapsed>.25)
 // Stage a fast rear impact on the loaded bridge. Run the live solver
 // with a normal throttle and verify meshes, impulse and ranking.
 await page.keyboard.down('w')
 const k=await page.evaluate(()=>{
  const g=window.__game,c=g.player.car,a=g.race.pack.reduce((a,b)=>a.metres<b.metres?a:b)
  c.position.x=a.x+4.35*Math.sin(a.angle)
  c.position.z=a.z+4.35*Math.cos(a.angle)
  c.angle=a.angle;c.speed=23
  return a.k
 })
 await page.waitForFunction(()=>window.__game.player.car.impact.source==='rival',null,{timeout:2500})
 const hit=await page.evaluate(k=>{
  const g=window.__game,c=g.player.car
  const meshes=g.world.group.parent.getObjectByName('Challengers').children
  return {speed:c.speed,id:c.impact.id,rival:g.race.pack[k].speed,visible:meshes.filter(o=>o.visible).length}
 },k)
 console.log(hit)
 assert.equal(hit.visible,7)
 assert(hit.speed<22&&hit.rival>5)
 await shot('impact',0)
 await page.keyboard.up('w')
 // Stop outside the circuit and pause halfway through. Only driving
 // time may count towards the sanction.
 await page.evaluate(()=>{
  const g=window.__game,c=g.player.car
  c.clearMotion();c.position.z+=36
 })
 await page.waitForFunction(()=>window.__game.race.progress.secondsLeft<3.9,null,{timeout:4000})
 await shot('warning',0)
 await page.keyboard.press('Escape')
 const left=await page.evaluate(()=>window.__game.race.progress.secondsLeft)
 await page.waitForTimeout(600)
 assert.equal(await page.evaluate(()=>window.__game.race.progress.secondsLeft),left)
 await page.click('#resume')
 await page.waitForFunction(()=>!window.__game.race.progress.off,null,{timeout:6000})
 await shot('penalty',300)
 const recovery=await page.evaluate(()=>{
  const g=window.__game,r=g.race
  return [r.place,r.progress.secondsLeft,r.progress.metres,Math.min(...r.pack.map(a=>a.metres))]
 })
 console.log(recovery)
 assert.equal(recovery[0],8)
 assert.equal(recovery[1],5)
 assert(recovery[2]<recovery[3])
})
