import {inspect} from './paddock.mjs'
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
const [label='streets',list='1,2,6']=process.argv.slice(2)
const log=[]
await inspect(label,async(page,shot)=>{
 await page.evaluate(async()=>{
  const g=window.__game
  g.state.started=true
  const {rounds,coursePath,survey,racePath}=await import('/src/game/rounds.ts')
  const {pilot}=await import('/checks/drivers/pilot.ts')
  const graph=(await g.map.getRoads()).surface()
  g.heat=async n=>{
   const r=rounds[n-1]
   g.race.release()
   g.climate.set(n===1?'sunset':n===2?'clear':'sunshower',true)
   g.race.choose('Expert')
   await g.race.start(r)
   const auto=pilot(survey(racePath(coursePath(graph,r),r.laps)),g.player.car,39,.39,1.53)
   g.driver.control=()=>{
    const input=auto.control()
    input.boost=Math.abs(input.steer)<.38
    return input
   }
  }
 })
 for(const n of list.split(',').map(Number)){
  await page.evaluate(n=>window.__game.heat(n),n)
  await page.waitForFunction(()=>window.__game.race.elapsed>0&&window.__game.state.screen==='drive',null,{timeout:50000})
  const seen=new Set(),streets=new Set()
  let count=0
  while(true){
   const data=await page.evaluate(()=>{
    const g=window.__game
    return {time:g.race.elapsed,done:g.state.screen==='finish',street:document.querySelector('#roadLabel span').innerText,
     area:document.querySelector('#arrival').hidden?'':document.querySelector('#arrival').innerText,
     position:g.race.place,metres:g.race.progress.metres}
   })
   assert(data.time<490)
   if(data.done)break
   if(data.street)streets.add(data.street)
   if(data.area&&!seen.has(data.area)){
    seen.add(data.area)
    log.push(data)
    if(count<6)await shot(n+'-location-'+(++count),430)
   }
   await page.waitForTimeout(265)
  }
  console.log(n,[...seen],streets.size)
  assert(seen.size>=2&&streets.size>=2)
  await writeFile('checks/out/'+label+'/journey.json',JSON.stringify(log))
 }
},false,'?driver=1')
