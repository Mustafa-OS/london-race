import {inspect} from './paddock.mjs'
import assert from 'node:assert/strict'
await inspect(process.argv[2]??'river',async(page,shot)=>{
 await page.evaluate(async()=>{
  const g=window.__game
  g.state.started=true
  g.world.expand()
  await g.reviewReady()
 })
 for(const [name,pose] of [
  ['approach',[1578,0,-1286,1528,0,-1288,56]],
  ['school',[1559,0,-1287,1517,0,-1275,58]],
  ['corner',[1568,0,-1287,1547,0,-1273,62]],
  ['entrance',[1559,0,-1288,1547,0,-1274,75]],
  ['landing',[1556,0,-1287,1555,0,-1185,62]],
  ['north',[1558,17,-1143,1540,15,-1191,54]],
  ['bridge',[1559,32,-1222,1554,10,-982,58]],
  ['tower',[3159,22,-579,3197,32,-682,56]]
 ]){
  await page.evaluate(async p=>{
   const g=window.__game
   if(!p[1]){
    await g.pose(p)
    const h=g.world.heightAt(p[0],p[2])
    p[1]=h+2.35;p[4]=h+2
   }
   await g.pose(p)
  },pose)
  await shot(name,930)
 }
 assert(await page.evaluate(()=>!!window.__game.scene.getObjectByName('City of London School')))
 assert(await page.evaluate(()=>!window.__game.scene.getObjectByName('Millennium race deck')))
},false,'?shots=1')
