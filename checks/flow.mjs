import {visit} from './visit.mjs'
import assert from 'node:assert/strict'

await visit(process.argv[2]||'exchange',async({page,snap,press})=>{
 await page.evaluate(async()=>{
  const {world:w,player:p,rail,transport}=window.__game
  const [x,z]=rail.entrances.find(e=>e.name==='Westminster').exit
  p.beginFoot(p.car.position.set(x,w.heightAt(x,z),z))
  transport.update();rail.update()
 })
 await press('e')
 await page.locator('#departures button').filter({hasText:'London Bridge'}).click()
 const wait=(f,v)=>page.waitForFunction(f,v,{timeout:39000})
 await wait(()=>window.__game.rail.journey?.x<=5)
 await press('g')
 // Watch the second pair of doors from a fixed position on the platform.
 await page.evaluate(()=>{
  const j=window.__game.rail.journey
  j.x=4.46;j.z=.34;j.yaw=.99;j.pitch=-.18
 })
 const at=t=>wait(t=>window.__game.rail.journey.stopTime>=t,t)
 await at(.31);await snap('waiting')
 await at(2.18);await snap('alighting')
 await at(3.98);await snap('boarding')
 await at(5.54);await snap('through')
 await page.evaluate(()=>{
  const j=window.__game.rail.journey
  j.x=2.27;j.z=6;j.yaw=Math.PI/2;j.pitch=0
 })
 await press('e')
 await wait(()=>window.__game.rail.journey.aboard)
 await press('f')
 await wait(()=>window.__game.rail.journey.seat===1)
 const seat=await page.evaluate(()=>{
  const j=window.__game.rail.journey
  return [j.sittingAt,j.seatSide]
 })
 assert.deepEqual(seat,[4,1])
 await snap('opposite')
 await wait(()=>window.__game.rail.journey.moving)
 await snap('near-door',3300)
 await press('f')
 await wait(()=>window.__game.rail.journey.seat===0)
 await snap('stand',800)
 await press('e')
 await wait(()=>window.__game.rail.journey.station==='Waterloo')
 await snap('arrived',1280)
 await wait(()=>window.__game.state.screen==='drive')
 await snap('street',680)
})
