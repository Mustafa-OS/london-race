// Full races using Chrome keyboard events only. Read the car for feedback,
// then tap or hold the same digital controls shown on the title.
import {inspect} from './paddock.mjs'
import {readFileSync} from 'node:fs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const [label='keyboard',courses='1,2,6',mode='0',sky='sunset']=process.argv.slice(2)
const results=[]
await inspect(label,async(page,shot,vite)=>{
 const load=p=>vite.ssrLoadModule('/'+p+'.ts')
 const {Roads}=await load('src/game/places')
 const {survey,rounds,coursePath,racePath}=await load('src/game/rounds')
 const {pilot}=await load('checks/drivers/pilot')
 const road=new Roads(JSON.parse(readFileSync('public/map/roads.json','utf8'))).surface()
 await page.keyboard.press('Enter')
 for(const number of courses.split(',').map(Number)){
  const r=rounds[number-1]
  const level=mode==='rotate'?results.length%3:Number(mode)
  const weather=sky==='varied'?['sunset','sunshower','shower','midnight','fog','clear','shifting'][results.length%7]:sky
  await page.locator('#rounds button').nth(number-1).click()
  await page.selectOption('#forecast',weather)
  await page.locator('#raceType button').nth(level).click()
  await page.click('#launch')
  await page.waitForFunction(()=>window.__game.race.elapsed<0&&window.__game.state.screen==='drive',null,{timeout:60000})
  const car={tune:await page.evaluate(()=>window.__game.player.car.tune)}
  const ai=pilot(survey(racePath(coursePath(road,r),r.laps)),car,36,.425,1.36)
  await shot(number+'-start',1050)
  const held=new Set(),start=performance.now(),hits=[],samples=[]
  let last=0,boost=0,metres=0,moving=0,resets=0,speed=0
  const release=async()=>{for(const k of held)await page.keyboard.up(k);held.clear()}
  await page.keyboard.down('w');held.add('w')
  const guard=(r.par*1.85+20)*1000
  while(performance.now()-start<guard){
   const s=await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>{
    const g=window.__game,c=g.player.car,r=g.race
    resolve({screen:g.state.screen,elapsed:r.elapsed,m:r.progress.metres,position:{x:c.position.x,z:c.position.z},
     angle:c.angle,steer:c.steer,speed:c.speed,charge:c.boost.charge,active:c.boost.active,collected:c.boost.collected,
     place:r.place,hit:c.impact.id,source:c.impact.source,off:r.progress.off})
   })))
   if(s.screen==='finish')break
   assert.equal(s.screen,'drive')
   if(s.elapsed<0)continue
   if(s.m>metres+.65){metres=s.m;moving=s.elapsed}
   if(s.active)boost+=s.elapsed-last
   speed=Math.max(speed,s.speed)
   if(s.hit>(hits.at(-1)?.id??0))hits.push({id:s.hit,m:s.m,source:s.source})
   if(!samples.length||s.elapsed-samples.at(-1).elapsed>.5)samples.push(s)
   last=s.elapsed
   if(s.elapsed-moving>2.1){
    await release()
    if(++resets>3)break
    await page.keyboard.press('x')
    moving=s.elapsed;metres=0
    continue
   }
   Object.assign(car,s)
   const input=ai.control(),want=new Set()
   if(input.throttle)want.add('w')
   if(input.brake)want.add('s')
   if(Math.abs(input.steer)>.03&&Math.abs(input.steer)>.75*Math.abs(s.steer))want.add(input.steer>0?'d':'a')
   if(s.charge&&input.throttle&&Math.abs(input.steer)<.29)want.add('Shift')
   for(const k of held)if(!want.has(k)){await page.keyboard.up(k);held.delete(k)}
   for(const k of want)if(!held.has(k)){await page.keyboard.down(k);held.add(k)}
  }
  await release()
  const end=await page.evaluate(()=>{const g=window.__game;return {time:g.race.elapsed,place:g.race.place,complete:g.state.screen==='finish',metres:g.race.progress.metres}})
  await shot(number+'-end',450)
  const brief={name:r.name,level,weather,...end,resets,boost,speed}
  console.log(brief)
  results.push({...brief,hits,samples})
  await writeFile('checks/out/'+label+'/keyboard.json',JSON.stringify(results))
  if(end.complete){
   assert.equal(await page.locator('#sectors span').count(),3*r.laps)
   await page.click('#resultsGrid')
  }else{
   await page.keyboard.press('Escape');await page.click('#toGrid')
  }
 }
})
assert(results.every(a=>a.complete&&a.speed<=30.0001&&a.boost>0))
