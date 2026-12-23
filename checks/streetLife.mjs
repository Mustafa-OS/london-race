import assert from 'node:assert/strict'
import {visit} from './visit.mjs'
import {writeFile} from 'node:fs/promises'
import {summarise} from './speed.ts'

// Observe a full cycle from a stationary eye-level position. Keep the
// simulation live and use its own signal clock for each exposure.
const [label='crossing',place='circus']=process.argv.slice(2)
const views={
 circus:[-946,-1000,-909,-1021],
 square:[-525,-753,-470,-736],
 west:[-240,-29,-193,-16],
 east:[182,2,238,-14]
}
assert.ok(views[place])
await visit(label,async({page,snap,dir})=>{
 await page.evaluate(async([x,z,u,v])=>{
  const g=window.__game
  g.world.update({x,z},{x:0,z:0})
  await g.world.settled()
  const y=g.world.heightAt(x,z)
  g.player.model.visible=false
  g.player.car.position.set(x,y,z)
  await g.pose([x,y+1.74,z,u,y+1.74,v,51])
  g.show('drive')
  const samples=window.observations=[]
  let last=performance.now()
  requestAnimationFrame(function observe(){
   const life=g.life,fleet=life.cars,crowd=life.people,now=performance.now()
   if(samples.length<4600)samples.push([life.seconds,now-last,fleet.length,crowd.length,
    fleet.filter(c=>c.speed<.25).length,crowd.filter(c=>c.crossing).length,fleet.filter(c=>c.speed>4).length])
   last=now
   requestAnimationFrame(observe)
  })
 },views[place])
 for(const [t,name] of [[4,'morning'],[15,'amber'],[24,'crossing'],[38.5,'ready'],[47,'again']]){
  await page.waitForFunction(t=>window.__game.life.seconds>=t,t)
  await snap(name)
 }
 const frames=await page.evaluate(()=>window.observations)
 const max=i=>Math.max(...frames.map(r=>r[i]))
 const counts={samples:frames.length,cars:max(2),people:max(3),stopped:max(4),crossing:max(5),running:max(6)}
 const timing=summarise(frames.slice(60).map(r=>r[1]))
 console.log(counts,timing)
 await writeFile(dir+'/traffic.json',JSON.stringify({counts,timing,frames}))
 assert.ok(counts.cars>=15&&counts.stopped>=1&&counts.running>=1)
 assert.ok(counts.people>9)
 if(place==='circus')assert.ok(counts.crossing>0)
},{query:'shots=1',webgl:process.argv.includes('--gl')})
