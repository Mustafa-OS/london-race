import {inspect} from './paddock.mjs'
import assert from 'node:assert/strict'
const label=process.argv[2]||'weather'
const full=process.argv.includes('--full')
await inspect(label,async(page,shot)=>{
 const air=async key=>{
  await page.evaluate(key=>window.__game.climate.set(key,true),key)
  await page.waitForTimeout(540)
 }
 await shot('sunset')
 for(const key of ['clear','midnight','shower']){
  await air(key)
  await shot(key)
 }
 await page.click('#options')
 await page.selectOption('#weather','sunset')
 await shot('settings',500)
 await page.click('#resume')
 await page.click('#play')
 await page.waitForFunction(()=>window.__game.world.expanded)
 await page.evaluate(()=>window.__game.streamed?.())
 await shot('bridge',300)
 for(const key of ['clear','midnight','shower','fog','sunshower']){
  await air(key)
  await shot(key+'-bridge')
 }
 for(const view of ['high','bonnet','low','normal']){
  await page.keyboard.press('b')
  await shot(view,430)
 }
 await page.keyboard.press('t')
 await page.locator('#rounds button').last().click()
 await shot('tour')
 await page.locator('#rounds button').first().click()
 await page.selectOption('#forecast','clear')
 await page.locator('#raceType button').nth(1).click()
 await shot('events')
 await page.click('#launch')
 await page.waitForFunction(()=>window.__game.race.elapsed<0&&window.__game.state.screen==='drive')
 await shot('grid',1060)
 await page.waitForFunction(()=>window.__game.race.elapsed>0)
 await page.keyboard.down('w')
 await shot('launch',1930)
 await shot('sprint',2700)
 await page.keyboard.up('w')
 await page.keyboard.press('x')
 await shot('recovery')
 const count=await page.evaluate(()=>window.__game.race.pack.length)
 assert.equal(count,7)
 assert.equal(await page.locator('#order li:visible').count(),8)
 if(full){
  await page.keyboard.press('Escape')
  await page.click('#toGrid')
  await page.selectOption('#forecast','midnight')
  await page.locator('#rounds button').nth(1).click()
  await page.click('#launch')
  await page.waitForFunction(()=>window.__game.race.elapsed<0&&window.__game.state.screen==='drive')
  await shot('moon-grid',1977)
  await page.waitForFunction(()=>window.__game.race.elapsed>0)
  await page.keyboard.down('w')
  await shot('moon-sprint',1510)
  await page.keyboard.up('w')
 }
 await page.keyboard.press('Escape')
 await page.selectOption('#weather','sunset')
 await page.click('#toGrid')
 await page.locator('#raceType button').first().click()
},process.argv.includes('--production'),process.argv.includes('--webgl')?'?webgl=1':'')
