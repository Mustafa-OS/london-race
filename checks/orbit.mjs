import assert from 'node:assert/strict'
import {inspect} from './paddock.mjs'
import {summarise} from './speed.ts'
import {writeFile} from 'node:fs/promises'
const [label='orbit',backend='webgpu']=process.argv.slice(2)
await inspect(label,async(page,shot)=>{
 await page.evaluate(()=>window.__game.applyQuality('normal'))
 await shot('start')
 await page.keyboard.press('Enter')
 await page.click('#launch')
 await page.waitForFunction(()=>window.__game.state.screen==='drive'&&window.__game.race.elapsed>-.5)
 await page.keyboard.down('w')
 await page.waitForFunction(()=>window.__game.player.car.speed>17)
 await page.mouse.move(1000,650)
 await page.mouse.down()
 await page.mouse.move(520,360,{steps:21})
 await page.waitForFunction(()=>window.__game.player.gaze.yaw>1.53,null,{timeout:2200})
 await shot('side',120)
 await page.mouse.move(84,145,{steps:22})
 await shot('behind',155)
 const state=()=>page.evaluate(()=>{
  const g=window.__game
  return {...g.player.gaze,speed:g.player.car.speed,metres:g.race.progress.metres}
 })
 const side=await state()
 assert(side.yaw>2.87&&side.lift>.87&&side.speed>20)
 await page.mouse.up()
 await shot('centre',800)
 const back=await state()
 assert(back.yaw===0&&back.lift===0&&back.metres>side.metres+8)
 await page.keyboard.up('w')
 await page.mouse.move(440,460)
 await page.mouse.down({button:'right'})
 await page.evaluate(()=>{
  const g=window.__game,f=g.times=[]
  const measure=now=>{f.push(now);if(f.length<610)requestAnimationFrame(measure)}
  requestAnimationFrame(measure)
 })
 for(let i=0;i<5;i++){
  await page.mouse.move(1690,250,{steps:59})
  await page.mouse.move(275,610,{steps:59})
 }
 await page.mouse.up({button:'right'})
 await page.waitForTimeout(790)
 const frames=await page.evaluate(()=>window.__game.times)
 const ms=frames.slice(1).map((a,i)=>a-frames[i])
 const data={side,back,count:ms.length,...summarise(ms),worst:Math.max(...ms)}
 console.log(data)
 await writeFile('checks/out/'+label+'/performance.json',JSON.stringify(data))
 assert(ms.length>=185)
 assert.equal((await state()).yaw,0)
 assert.equal(await page.evaluate(()=>window.__game.state.screen),'drive')
 await page.keyboard.press('Escape')
 await page.mouse.move(200,220);await page.mouse.down();await page.mouse.move(880,465);await page.mouse.up()
 assert.equal((await state()).blend,0)
},false,backend==='webgl'?'?webgl=1':'')
