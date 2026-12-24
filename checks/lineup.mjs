import assert from 'node:assert/strict'
import {inspect} from './paddock.mjs'
import cars from '../src/game/chassis.json' with {type:'json'}
await inspect(process.argv[2]||'lineup',async(page,shot)=>{
 await shot('title')
 await page.click('#collection')
 for(const [i,d] of cars.entries()){
  await page.locator('#catalogue button').nth(i).click()
  await page.waitForFunction(name=>document.querySelector('#carName').textContent===name,d.name)
  await shot(d.id,400)
  if(process.argv.includes('--turn')){
   await page.mouse.move(1120,480)
   await page.mouse.down();await page.mouse.move(1230,480,{steps:12});await page.mouse.up()
   await shot(d.id+'-rear',300)
   await page.mouse.down();await page.mouse.move(875,480,{steps:21});await page.mouse.up()
   await shot(d.id+'-nose',300)
   await page.mouse.down();await page.mouse.move(1120,480,{steps:12});await page.mouse.up()
  }
 }
 await page.locator('#catalogue button').first().click()
 await page.waitForFunction(()=>document.querySelector('#carName').textContent==='Kestrel S')
 await page.locator('#paint button').nth(6).click()
 await page.click('#confirm')
 await page.reload()
 await page.waitForFunction(()=>window.__game?.ready)
 assert.equal(await page.evaluate(()=>window.__game.player.colour),'00735c')
 await shot('custom')
 await page.click('#collection')
 await page.locator('#paint button').first().click()
 await page.click('#confirm')
 await page.click('#competition')
 await shot('tracks',1000)
 await page.click('#launch')
 await page.waitForFunction(()=>window.__game.race.current&&window.__game.race.elapsed>0)
 await page.keyboard.down('w')
 await shot('start',1470)
 await page.keyboard.up('w')
 assert.equal(await page.evaluate(()=>window.__game.player.design.id),'kestrel')
},process.argv.includes('--production'))
