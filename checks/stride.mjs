import {visit} from './visit.mjs'
import {summarise} from './speed.ts'
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
await visit(process.argv[2]||'stride',async({page,press,snap,dir})=>{
 await page.evaluate(()=>window.__game.applyQuality('normal'))
 await press('e')
 await page.waitForFunction(()=>window.__game.player.human.root.visible)
 await page.waitForTimeout(1400)
 const start=await page.evaluate(()=>{
  const g=window.__game
  const profile=window.__stride={frames:[],done:false,hidden:false}
  let t=performance.now()
  function sample(){
   const now=performance.now(),p=g.player.car.position
   if(document.hidden)profile.hidden=true
   profile.frames.push([now-t,p.x,p.y,p.z,g.player.foot.pace])
   t=now
   if(!profile.done)requestAnimationFrame(sample)
  }
  requestAnimationFrame(sample)
  return {p:g.player.car.position.toArray(),park:[...g.transport.parking.saved.values()][0].position.toArray(),adapter:g.adapter}
 })
 await page.keyboard.down('Shift')
 await page.keyboard.down('w')
 await page.waitForFunction(()=>window.__game.player.car.position.x< -141,null,{timeout:42000})
 await page.keyboard.up('w')
 await page.keyboard.down('s')
 await page.waitForFunction(()=>window.__game.player.car.position.x>42.5,null,{timeout:43000})
 await page.keyboard.up('s')
 await page.keyboard.up('Shift')
 const {frames,hidden}=await page.evaluate(()=>{
  window.__stride.done=true
  return window.__stride
 })
 const summary=summarise(frames.map(a=>a[0]))
 const distance=Math.max(...frames.map(f=>start.p[0]-f[1]))
 const maxGrade=Math.max(...frames.slice(1).map((f,i)=>Math.abs(f[2]-frames[i][2])))
 await writeFile(dir+'/stride.json',JSON.stringify({start,frames,summary,distance,maxGrade,hidden}))
 console.log({start,summary,distance,maxGrade,hidden})
 assert.equal(hidden,false)
 assert.ok(distance>185)
 assert.ok(maxGrade<.14)
 await snap('back',500)
 await press('e')
 await page.waitForFunction(()=>!window.__game.player.walking)
 assert.deepEqual(await page.evaluate(()=>window.__game.player.car.position.toArray()),start.park)
})
