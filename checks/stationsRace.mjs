import {inspect} from './paddock.mjs'
import portals from '../src/world/portals.json' with {type:'json'}
import assert from 'node:assert/strict'

// Use only the original entrance coordinates and photographed ground grade.
// Verify all twenty street exteriors, including the secondary exits.
await inspect(process.argv[2]||'street-tube',async(page,shot)=>{
 await page.evaluate(async()=>{
  const g=window.__game
  await g.reviewReady()
  g.applyQuality('normal')
 })
 const chosen=new Set()
 for(const [i,[name,x,z,a,type]] of portals.entries()){
  if(!process.argv.includes('--full')&&chosen.has(name))continue
  chosen.add(name)
  const score=await page.evaluate(async({name,x,z,a,type,i})=>{
   const g=window.__game,w=g.world
   g.climate.set(i%3===1?'midnight':i%3===2?'clear':'sunset',true)
   const u=type==='steps'?5:8,v=type==='steps'?8:10
   const cx=x+u*Math.cos(a)+v*Math.sin(a),cz=z-u*Math.sin(a)+v*Math.cos(a)
   await g.pose([cx,11,cz,x,11,z,52])
   g.frontages(g.camera.position.clone().set(x,0,z))
   const entrances=g.scene.children.filter(c=>c.visible&&c.children.some(t=>t.name.startsWith('Subway')&&t.name.includes(name)))
   const station=entrances.find(c=>Math.hypot(c.position.x-x,c.position.z-z)<.1)
   if(!station)return false
   const h=station.position.y
   const y=w.contact(cx,cz,h)?.y??w.heightAt(cx,cz)
   await g.pose([cx,Math.abs(y-h)<1?y+1.72:h+1.72,cz,x,h+2.02,z,52])
   g.frontages(g.camera.position.clone().set(x,h,z))
   return station.visible
  },{name,x,z,a,type,i})
  assert(score,name+' '+i)
  await shot(i+'-'+name.replaceAll(' ','-'),530)
 }
 assert.equal(chosen.size,7)
},false,'?shots=1')
