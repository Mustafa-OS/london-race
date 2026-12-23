import {visit} from './visit.mjs'
import assert from 'node:assert/strict'
await visit(process.argv[2]??'replay',async({page,snap})=>{
 await page.evaluate(async()=>{
  const g=window.__game
  const {recording}=await import('/src/game/recording.ts')
  const player=g.player
  const {clear,show}=recording(player.model.parent,player)
  g.testGhost=kind=>{
   const c=player.car,{x,z}=c.position
   const track=[0,1,2].map(t=>[t,x-3-t*2,g.world.heightAt(x-3-t*2,z),z+1.9,c.angle,kind])
   show(track,.33,.016)

  }
 })
 for(const kind of ['hatch','foot','bike']){
  await page.evaluate(kind=>window.__game.testGhost(kind),kind)
  if(kind!=='hatch')await page.waitForFunction(kind=>window.__game.player.model.parent.getObjectByName('Ghost '+kind).getObjectByName('Person'),kind)
  const items=await page.evaluate(kind=>{
   const g=window.__game,scene=g.player.model.parent
   for(let i=0;i<25;i++)g.testGhost(kind)
   if(scene.getObjectByName('Ghost '+kind).getObjectByName('Contact'))throw Error('ghost has a floor')
   return scene.children.filter(o=>o.name.startsWith('Ghost ')&&o.visible).map(o=>o.name)
  },kind)
  assert.deepEqual(items,['Ghost '+kind])
  await snap(kind,250)
 }
})
