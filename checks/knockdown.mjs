import {inspect} from './paddock.mjs'
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
const [label='posts',backend='webgpu']=process.argv.slice(2)
await inspect(label,async(page,shot)=>{
 const data=[]
 await page.evaluate(async()=>{
  const g=window.__game
  g.show('title')
  g.applyQuality('normal')
  await g.reviewReady()
 })
 await shot('cover')
 await page.click('#play')
 await page.waitForFunction(()=>window.__game.state.screen==='drive')
 await page.evaluate(async()=>{
  const g=window.__game,c=g.player.car
  const {posts}=await import('/src/world/breakaways.ts')
  const pin=posts[30],lamp=posts[69]
  g.targets=[pin,lamp,{kind:'lamp',x:-197.77,z:-42.25},{kind:'streetPlate',x:-196.66,z:-24.96}]
  c.position.set(pin.x-6,g.world.heightAt(pin.x-6,pin.z),pin.z)
  c.angle=-Math.PI/2
  g.player.restart()
  c.speed=14
 })
 await page.keyboard.down('w')
 await page.waitForFunction(()=>window.__game.world.damage.size>0,null,{timeout:3000})
 await page.keyboard.up('w')
 const hit=await page.evaluate(()=>{
  const g=window.__game,c=g.player.car
  const result={speed:c.speed,address:g.world.damage.keys()}
  c.clearMotion()
  return result
 })
 console.log(hit)
 assert(hit.speed>12&&hit.address.some(k=>k.startsWith('bridgePin@')))
 await shot('pins',270)
 for(const id of [1,2,3]){
  const site=await page.evaluate(async id=>{
   const g=window.__game,{world:w,player:p}=g,c=p.car
   const {x,z,kind}=g.targets[id],y=w.heightAt(x,z)
   const pose=[x-8,y+2.1,z+6,x,y+(id===1?2.2:1.4),z,51]
   await g.pose(pose)
   c.clearMotion()
   c.position.set(x-3.65,y,z+(id===1?1.07:0))
   c.angle=-Math.PI/2
   p.restart();p.update(0)
   return {x,z,y,kind}
  },id)
  await shot('before-'+id,500)
  const result=await page.evaluate(({x,z,kind})=>{
   const g=window.__game,c=g.player.car,w=g.world
   c.speed=18
   for(let i=0;i<12&&!w.damage.get(kind,x,z);i++)c.step({steer:0,brake:0,handbrake:false,throttle:1})
   const speed=c.speed
   c.clearMotion()
   g.player.update(0)
   g.show('drive')
   return {kind,speed,x:c.position.x,y:c.position.y,z:c.position.z,struck:!!w.damage.get(kind,x,z)}
  },site)
  console.log(result)
  data.push(result)
  await page.waitForTimeout(200)
  await page.evaluate(()=>window.__game.show('photo'))
  await shot('fall-'+id,30)
  await page.evaluate(()=>window.__game.show('drive'))
  await page.waitForTimeout(1100)
  await page.evaluate(()=>window.__game.show('photo'))
  await shot('after-'+id,30)
 }
 await writeFile('checks/out/'+label+'/results.json',JSON.stringify(data,null,1))
 assert(data.every(r=>r.struck&&r.speed>15))
 await page.evaluate(()=>window.__game.show('title'))
 await page.click('#competition')
 await page.click('#launch')
 await page.waitForFunction(()=>window.__game.state.screen==='drive')
 assert.equal(await page.evaluate(()=>window.__game.world.damage.size),0)
 await shot('restart')
},false,'?shots=1'+(backend==='webgl'?'&webgl=1':''))
