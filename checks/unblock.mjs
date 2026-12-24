import {inspect} from './paddock.mjs'
import assert from 'node:assert/strict'
await inspect(process.argv[2]??'unblock',async(page,shot)=>{
 await page.click('#competition')
 await page.locator('#rounds button').first().click() // Westminster Bridge
 await page.click('#launch')
 await page.waitForFunction(()=>window.__game.state.screen==='drive'&&window.__game.race.elapsed>0)
 await page.keyboard.down('w')
 // With the bollards gone, the south railing is off course. Drive into
 // the north approach rail while still inside the line of the first gate.
 await page.waitForFunction(()=>window.__game.race.progress.metres>13)
 await page.keyboard.down('a')
 await page.waitForTimeout(655)
 await page.keyboard.up('a')
 await page.waitForFunction(()=>document.querySelector('#notes').textContent.startsWith('Blocked'),null,{timeout:7500})
 assert.equal(await page.evaluate(()=>window.__game.race.progress.off),false)
 const first=await page.evaluate(()=>[window.__game.race.elapsed,window.__game.race.progress.metres])
 await shot('notice',0)
 await page.waitForFunction(()=>document.querySelector('#notes').textContent==='Back on course',null,{timeout:6000})
 const after=await page.evaluate(()=>[window.__game.race.elapsed,window.__game.race.progress.metres])
 assert(after[0]-first[0]>1.4)
 assert(after[1]<first[1]-2)
 await page.waitForFunction(m=>window.__game.race.progress.metres>m+20,first[1])
 await page.keyboard.up('w')
 await shot('moving',0)
 const parked=await page.evaluate(()=>window.__game.race.progress.metres)
 await page.waitForTimeout(4400)
 assert(await page.evaluate(()=>window.__game.race.progress.metres)>=parked-1)
 console.log({first,after,parked})

 // Repeat the original right turn. The pins break, so the car now
 // reaches the outer parapet and must serve the full off-track penalty.
 await page.keyboard.press('r')
 await page.waitForFunction(()=>window.__game.race.elapsed<0)
 await page.waitForFunction(()=>window.__game.state.screen==='drive'&&window.__game.race.elapsed>0)
 await page.keyboard.down('w')
 await page.waitForFunction(()=>window.__game.race.progress.metres>28)
 await page.keyboard.down('d')
 await page.waitForTimeout(445)
 await page.keyboard.up('d')
 await page.waitForFunction(()=>document.querySelector('#notes').textContent.startsWith('Blocked'),null,{timeout:7500})
 const outside=await page.evaluate(()=>{
  const {race,world}=window.__game
  return {start:race.elapsed+race.progress.secondsLeft-5,off:race.progress.off,
   distance:race.progress.metres,pins:world.damage.keys().filter(k=>k.startsWith('bridgePin@'))}
 })
 assert(outside.off&&outside.pins.length>0)
 await shot('parapet',0)
 await page.waitForFunction(()=>document.querySelector('#notes').textContent.includes('Back of grid'),null,{timeout:6000})
 const reset=await page.evaluate(()=>{
  const {race}=window.__game
  return {time:race.elapsed,distance:race.progress.metres,off:race.progress.off,place:race.place}
 })
 assert(reset.time-outside.start>=5)
 assert(reset.distance<outside.distance-2&&!reset.off)
 assert.equal(reset.place,8)
 await shot('penalty',0)
 await page.waitForFunction(m=>window.__game.race.progress.metres>m+20,outside.distance)
 await page.keyboard.up('w')
 console.log({outside,reset})
})
