// A light finish and a broadside view expose any dark door trim crossing
// the outer body shell. Inspect the real garage with a mouse drag.
import assert from 'node:assert/strict'
import {inspect} from './paddock.mjs'
await inspect(process.argv[2]??'panels',async(page,shot)=>{
 await page.click('#collection')
 const cars=page.locator('#catalogue button')
 assert.equal(await cars.count(),12)
 const bounds=await page.locator('#spin').boundingBox()
 const x=bounds.x+bounds.width*.62,y=bounds.y+bounds.height*.55
 await page.mouse.move(x,y)
 await page.mouse.down()
 await page.mouse.move(x-(process.argv.includes('--front')?202:77),y,{steps:8})
 await page.mouse.up()
 for(let i=0;i<12;i++){
  await cars.nth(i).click()
  await page.waitForSelector('#confirm:enabled')
  await page.getByLabel('Pearl',{exact:true}).click()
  const id=await page.evaluate(()=>window.__game.player.design.id)
  assert.match(id,/^[a-z]+$/)
  await shot(id,300)
 }
 await page.click('#leaveGarage')
})
