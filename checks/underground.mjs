// Run with the local Chrome debug port live. Capture both faces of the
// Westminster approach plus signs in areas without a full station building.
import assert from 'node:assert/strict'
import {inspect} from './paddock.mjs'
import survey from '../src/world/undergroundSigns.json' with {type:'json'}

const views=[
 ['westminster',-247,-27,-1,'sunset',4],
 ['whitehall-ahead',-327,-121,-1,'midnight'],
 ['whitehall-return',-327,-121,1,'clear'],
 ['oxford-circus',-1462,-1571,1,'clear'],
 // The north face stands against a station wall. Shoot from the open plaza.
 ['tower-hill',3076,-1112,1,'midnight'],
 ['piccadilly',-913,-993,-1,'sunset'],
]
if(process.argv[3])assert(views.some(([label])=>label===process.argv[3]),'Unknown Underground camera')
await inspect(process.argv[2]||'underground',async(page,shot)=>{
 await page.evaluate(async()=>{
  const g=window.__game
  await g.reviewReady()
  g.applyQuality('normal')
 })
 for(const [label,tx,tz,face,time,offset=-4] of views){
  if(process.argv[3]&&process.argv[3]!==label)continue
  const site=survey.sites.find(([x,z])=>Math.hypot(x-tx,z-tz)<3)
  assert(site,label+' lost its surveyed location')
  const seen=await page.evaluate(async({site,face,time,offset})=>{
   const [x,z,angle]=site,g=window.__game,w=g.world
   const dx=Math.sin(angle),dz=Math.cos(angle)
   g.climate.set(time,true)
   await g.pose([x+face*11*dx,11,z+face*11*dz,x,11,z,53])
   const h=w.contact(x,z)?.y
   if(!Number.isFinite(h))return 'no pavement loaded'
   for(const back of [10,8,6])for(const side of [offset,-offset,-2,2,0]){
    const cx=x+back*face*dx+side*dz,cz=z+back*face*dz-side*dx
    if(Array.from({length:10},(_,i)=>(i+1)/10).some(t=>w.solid(x+t*(cx-x),z+t*(cz-z),.2)))continue
    const y=w.contact(cx,cz,h)?.y??w.heightAt(cx,cz)
    await g.pose([cx,Math.abs(y-h)<1?y+1.72:h+1.72,cz,x,h+2.2,z,49])
    g.frontages(g.camera.position.clone().set(x,h,z))
    const posts=g.scene.getObjectByName('Underground posts')
    if(!posts?.visible||!g.scene.getObjectByName('Underground lettering')?.visible)return 'batch hidden'
    const a=posts.instanceMatrix.array
    for(let i=0;i<posts.count*16;i+=16){
     if(Math.hypot(a[i+12]-x,a[i+13]-h,a[i+14]-z)<.01)return true
    }
    return 'not present in street batch'
   }
   return 'all camera positions obstructed'
  },{site,face,time,offset})
  assert.equal(seen,true,label+' '+seen)
  await shot(label,650)
 }
},false,'?shots=1')
