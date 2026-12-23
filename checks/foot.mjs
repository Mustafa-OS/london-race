import assert from 'node:assert/strict'
import {visit} from './visit.mjs'
const label=process.argv[2]??'foot'
await visit(label,async({page,snap,press})=>{
 const foot=async()=>page.evaluate(()=>{
  const {player:p,transport:{parking}}=window.__game
  return {p:p.car.position.toArray(),v:p.car.speed,s:p.foot.pace,visible:p.human.root.visible,walk:p.walking,mode:p.mode,
   parked:[...parking.saved].map(([id,row])=>[id,row.mode,row.position.toArray()])}
 })
 const down=k=>page.keyboard.down(k),up=k=>page.keyboard.up(k)
 const before=await foot()
 await press('e');await snap('exit',380)
 const start=await foot()
 assert.ok(start.walk&&start.visible)
 assert.deepEqual(start.parked[0][2],before.p)
 await down('w')
 await page.waitForFunction(()=>window.__game.player.foot.pace>1.62)
 await snap('walk',950)
 await down('Shift')
 await page.waitForFunction(()=>window.__game.player.foot.pace>5.35)
 await snap('run',430)
 await press('Space')
 await page.waitForFunction(()=>!window.__game.player.foot.grounded&&window.__game.player.foot.vertical<1.2)
 await snap('jump')
 await page.waitForFunction(()=>window.__game.player.foot.grounded)
 await up('w')
 assert.ok(start.p[0]-(await foot()).p[0]>6)
 assert.deepEqual((await foot()).parked,start.parked)
 await down('s')
 await page.waitForFunction(()=>document.querySelector('#nearby').textContent.includes('Hatchback'))
 await up('s');await up('Shift')
 await snap('return',260)
 await press('e')
 const back=await foot()
 assert.ok(!back.walk&&!back.visible)
 assert.equal(back.parked.length,0)
 assert.deepEqual(back.p,before.p)
 await down('w')
 await page.waitForFunction(()=>window.__game.player.car.speed>8)
 await up('w')
 await press('e')
 await page.waitForFunction(()=>window.__game.player.walking)
 const parked=await foot()
 assert.equal(parked.v,0)
 assert.equal(parked.parked.length,1)
 assert.ok(parked.parked[0][2][0]<start.p[0]-6)
 await page.mouse.move(680,580)
 await page.mouse.down();await page.mouse.move(1340,515,{steps:10});await page.mouse.up()
 await page.mouse.wheel(0,-430)
 await snap('orbit',350)
 await press('e')
 for(const mode of ['hatch','sport','taxi','electric','bike']){
  await page.evaluate(mode=>window.__game.player.use(mode),mode)
  const original=await foot()
  await press('e')
  const walking=await foot()
  assert.ok(walking.walk,mode)
  assert.deepEqual(walking.parked[0][2],original.p)
  await press('e')
  const again=await foot()
  assert.ok(!again.walk&&again.mode===mode)
  assert.deepEqual(again.p,original.p)
 }
 // Prove an unoccupied street ride can be taken, moved and left independently.
 await page.evaluate(async()=>{
  const {world:w,player:p,transport:t}=window.__game
  const target=w.places.landmarks['Piccadilly Circus']
  const {arrive}=await import('/src/game/travel.ts')
  await arrive(p.car,target)
  p.use('hatch')
  t.update()
 })
 await press('e')
 assert.ok((await foot()).walk)
 await page.evaluate(async()=>{
  const {player:p,transport:t}=window.__game
  const {stepOut}=await import('/src/move/onFoot.ts')
  for(const row of t.parking.nearby){
   if(row.mode!=='bike'||t.parking.saved.has(row.id))continue
   const feet=stepOut(p.foot.space,row)
   if(!feet)continue
   p.beginFoot(feet,row.angle)
   t.update()
   if(document.querySelector('#nearby').textContent.includes('Hire bike'))return
  }
  throw Error('No accessible dock')
 })
 await snap('dock',400)
 await press('e')
 assert.equal((await foot()).mode,'bike')
 await press('e')
 assert.equal((await foot()).parked.length,2)
 await snap('left-bike',320)
 // Separate pier landing from road and verify the same boat gets boarded again.
 await page.evaluate(async()=>{
  const {world:w,player:p,transport:t}=window.__game
  w.update({x:-132,z:-109},{x:0,z:0});await w.settled()
  p.car.position.set(-132,2,-109);p.use('boat')
  for(let i=0;i<70;i++)t.update()
  const row=t.jet.boats.find(b=>b.position.distanceTo(p.car.position)<78)
  if(!row)throw Error('Missing Westminster boat')
  const q=t.jet.landing(row.position)
  p.beginFoot(q,Math.atan2(q.x-row.position.x,q.z-row.position.z))
  t.update()
 })
 await snap('mooring',530)
 await press('e')
 const boat=await foot()
 assert.ok(!boat.walk&&boat.mode==='boat')
 await press('e')
 assert.ok((await foot()).walk)
 await snap('pier',430)
 await press('e')
 assert.deepEqual((await foot()).p,boat.p)
 assert.ok(!(await foot()).walk)
 console.log('All six rides, stopping, returning, walk, run, jump, club dock and pier passed.')
})
