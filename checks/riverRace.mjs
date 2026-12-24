import {inspect} from './paddock.mjs'
import assert from 'node:assert/strict'
await inspect(process.argv[2]??'river',async(page,shot)=>{
 await page.evaluate(async()=>{
  const g=window.__game
  g.state.started=true
  g.world.expand()
  g.world.raceBridge=true
  await g.reviewReady()
 })
 for(const [name,pose] of [
  ['north',[1558,17,-1143,1540,15,-1191,54]],
  ['school',[1556,15.6,-1217,1545,14.6,-1165,63]],
  ['south',[1554,18,-1073,1552,14,-932,57]],
  ['bend',[1551,15,-904,1535,10,-872,64]],
  ['exit',[1144,13,-1162,1133,10,-1202,57]],
  ['tower',[3159,22,-579,3197,32,-682,56]]
 ]){
  await page.evaluate(async p=>{await window.__game.pose(p)},pose)
  await shot(name,930)
 }
 assert(await page.evaluate(()=>!!window.__game.scene.getObjectByName('Millennium race deck')))
},false,'?shots=1')
