import {visit} from './visit.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

await visit(process.argv[2]||'transfer',async({page,press,snap,dir})=>{
 const log=[]
 await page.evaluate(async()=>{
  const g=window.__game,w=g.world,p=g.player
  const [x,z]=g.rail.entrances.find(e=>e.name==='Piccadilly Circus').at(0,1.65)
  w.update({x,z},{x:0,z:0})
  await w.settled()
  p.beginFoot(p.car.position.set(x,w.heightAt(x,z),z))
  g.transport.update();g.rail.update()
 })
 const sample=async name=>{
  const t=await page.evaluate(()=>{
   const {rail:{journey:j},stats,state}=window.__game
   return {screen:state.screen,at:j?.station,phase:j?.phase,x:j?.x,z:j?.z,time:j?.time,gpu:stats().gpu}
  })
  log.push([name,t])
  console.log(name,t.at,t.phase,Math.round(t.gpu/1e6))
  await snap(name,220)
 }
 const wait=(fn,arg,timeout=33000)=>page.waitForFunction(fn,arg,{timeout})
 async function destination(name){
  await page.locator('#departures button').filter({hasText:name}).click({timeout:3700})
  await wait(n=>window.__game.rail.journey?.end===n&&window.__game.state.screen==='train',name)
 }
 await press('e')
 await destination('Hyde Park Corner')
 await wait(()=>window.__game.rail.journey.x<4)
 await sample('circus-platform')
 await wait(()=>window.__game.rail.journey.aboard)
 await press('f')
 await wait(()=>window.__game.rail.journey.seat===1)
 assert.ok(await page.locator('#railGuide').isHidden())
 await sample('piccadilly')
 await wait(()=>window.__game.rail.journey.moving)
 await press('e')
 await wait(()=>window.__game.rail.journey.out)
 await press('t')
 await sample('connection')
 await wait(()=>window.__game.state.screen==='station')
 assert.equal(await page.locator('#stationName').textContent(),'Green Park')
 assert.equal(await page.locator('#departures button').count(),3)
 const before=await page.evaluate(()=>window.__game.rail.journey.x)
 assert.ok(before>26&&before<27)
 await sample('change')
 await destination('London Bridge')
 await sample('continuation')
 await wait(()=>window.__game.rail.journey.x<4)
 await sample('green-park')
 await wait(()=>window.__game.rail.journey.moving)
 await sample('jubilee')
 await wait(()=>window.__game.rail.journey.station==='Westminster')
 await sample('westminster')
 await wait(()=>window.__game.rail.journey.station==='Westminster'&&window.__game.rail.journey.moving)
 await press('e')
 await wait(()=>window.__game.rail.journey.out)
 await sample('waterloo')
 await wait(()=>window.__game.state.screen==='drive')
 await sample('way-out')
 assert.ok(await page.evaluate(()=>{
  const {player:p,rail}=window.__game,e=rail.entrances.find(e=>e.name==='Waterloo')
  return p.walking&&Math.hypot(p.car.position.x-e.pt[0],p.car.position.z-e.pt[1])<3.55
 }))
 await writeFile(dir+'/trip.json',JSON.stringify(log,null,2))
},{query:'driver=1'})
