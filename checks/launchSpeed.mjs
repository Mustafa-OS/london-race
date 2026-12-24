// Measure the busy start with all seven opponents. Keep capture overhead
// out of the measurement, and leave antialiasing and resolution untouched.
import {inspect} from './paddock.mjs'
import {summarise} from './speed.ts'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const [label='launch-speed',tracks='5,4,7,1',seconds='22',style='']=process.argv.slice(2)
const output=[]
await inspect(label,async(page,shot)=>{
 await page.evaluate(async()=>{
  const g=window.__game
  g.prefs.sound=false
  g.applyQuality('normal')
  const {rounds,survey,coursePath}=await import('/src/game/rounds.ts')
  const {pilot}=await import('/checks/drivers/pilot.ts')
  g.state.started=true
  g.study={rounds,survey,coursePath,pilot,roads:(await g.map.getRoads()).surface()}
 })
 for(const n of tracks.split(',').map(Number)){
  await page.evaluate(async ({n,style})=>{
   const g=window.__game
   const {rounds,survey,coursePath,roads,pilot}=g.study,r=rounds[n-1]
   g.race.release()
   if(style==='traffic'){
    const {garage}=await import('/src/game/garage.ts')
    await g.player.select(garage[({4:5,11:4,5:10,9:5})[n]??0])
   }
   g.climate.set(style==='traffic'?(n===5?'sunset':'shifting'):n===5?'fog':n===4?'midnight':n===7?'sunshower':'shower',true)
   g.race.choose('Expert')
   await g.race.start(r)
   const bot=pilot(survey(coursePath(roads,r)),g.player.car,38,.39,1.53)
   g.driver.control=()=>bot.control()
  },{n,style})
  await page.waitForFunction(()=>window.__game.race.elapsed>-1.94&&window.__game.state.screen==='drive')
  await shot('grid-'+n,0)
  const data=await page.evaluate(async duration=>{
   const g=window.__game,frames=[],cost=[],bumps=[]
   let prev=0
   while(g.race.elapsed<duration){
    const now=await new Promise(requestAnimationFrame)
    if(g.race.elapsed<0)continue
    if(document.hidden||g.state.screen!=='drive')throw Error('Stopped rendering')
    if(prev)frames.push(now-prev)
    if(prev&&now-prev>24)bumps.push(+g.race.elapsed.toFixed(2))
    const r=g.r.info.render
    cost.push([r.drawCalls,r.triangles,performance.now()-now,g.stats().gpu])
    prev=now
   }
   g.driver.control=undefined
   return {frames,cost,bumps,index:g.race.progress.index,drivers:g.race.pack.length}
  },Number(seconds))
  assert.equal(data.drivers,7)
  await shot('action-'+n,0)
  const stats=summarise(data.frames)
  const avg=i=>Math.round(data.cost.reduce((s,a)=>s+a[i],0)/data.cost.length)
  console.log(n,data.index,stats.fps.toFixed(2),stats.low1.toFixed(2),data.bumps.length,avg(0),avg(1),avg(2),avg(3))
  output.push({n,...stats,...data})
  await writeFile('checks/out/'+label+'/stats.json',JSON.stringify(output))
 }
},false,'?driver=1&profile=1')
