// Run the same 60 Hz player and opponent steps between rendered frames.
// A corner screening test, never a substitute for a visible frame-time run.
import {inspect} from './paddock.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const [label='single-file',courses='9,8',trials='12']=process.argv.slice(2)
const output=[]
await inspect(label,async(page,shot)=>{
 await page.click('#competition')
 for(const course of courses.split(',').map(Number)){
  await page.evaluate(async course=>{
   const g=window.__game
   g.prefs.sound=false
   const {rounds,coursePath,survey,racePath}=await import('/src/game/rounds.ts')
   const {garage}=await import('/src/game/garage.ts')
   const {pilot}=await import('/checks/drivers/pilot.ts')
   const r=rounds[course-1]
   const line=survey(racePath(coursePath((await g.map.getRoads()).surface(),r),r.laps))
   g.corner={r,line,garage,pilot}
   g.state.started=true
   g.world.expand()
  },course)
  for(let j=0;j<Number(trials);j++){
   const result=await page.evaluate(async({course,j})=>{
    const g=window.__game,{r,line,garage,pilot}=g.corner
    const limit=course===5?line.total-1:course===2?1130:course===11?1810:course===9?390:course===8?1100:Math.min(600,line.total-10)
    const model=garage[(j*5+(course===2?8:course===11?5:course===9?11:6))%12]
    const level=(j+(course===9?0:2)+Math.floor(j/12))%3
    const climate=j===0&&course===11?'fog':j===0&&course===2?'sunset':course===6&&j>=24?'clear':['shifting','clear','shower','midnight','sunshower','fog'][(j+Math.floor(j/12)*3+(course===9?0:1))%6]
    g.climate.set(climate,true)
    g.player.grip(g.climate.update(0,true))
    await g.player.select(model)
    const c=g.player.car
    g.race.choose(['Club','Expert','Pro'][level])
    await g.race.start(r)
    if(g.state.screen!=='drive')throw Error('No start')
    const {world}=g
    const keys=new Set()
    for(let i=0;i<line.last&&line.metres[i]<limit+230;i+=30){
     const [x,z]=line.at(i)
     for(const dx of [-55,0,55])for(const dz of [-55,0,55])keys.add(Math.floor((x+dx)/250)+'_'+Math.floor((z+dz)/250))
    }
    const tiles=await Promise.all([...keys].filter(k=>world.index.tiles.includes(k)).map(async k=>[k,world.loaded.get(k)??await world.read('/tiles/'+k+'/collision.bin')]))
    for(const [k,data] of tiles)world.loaded.set(k,data)
    const ai=pilot(line,c,[26,38,58][level],.39,level?1.53:1.26)
    if(j===0){
     const pivot=course===2?1087:course===11?1754:course===6?419:course===8?983:305
     const scan=[]
     for(let i=pivot-16;i<pivot+10;i+=2){
      const [x,z]=line.at(i),[u,v]=line.at(i+3),[a,b]=line.at(i-3)
      const f=Math.atan2(a-u,b-v)
      let strip=''
      for(let q=-4;q<=4;q+=.25){
       const xx=x+Math.cos(f)*q,zz=z-Math.sin(f)*q
       strip+=c.blocked(xx,world.heightAt(xx,zz)+.12,zz,c.radius,1.26)?'#':!q?'|':'.'
      }
      scan.push([i,+x.toFixed(1),+z.toFixed(1),strip])
     }
     g.scan=scan
    }
    const hits=[],trace=[]
    let moving=-3,i=0,lastSpeed=0,top=0
    while(g.race.elapsed<(course===5?320:130)&&g.race.progress.metres<limit&&g.state.screen==='drive'){
     g.player.grip(g.climate.update(1/60,true))
     if(g.race.tick(1/60))continue
     const input=ai.control()
     if(Math.abs(input.steer)<.49)input.boost=true
     if(!hits.length&&i>limit-198&&Math.round(g.race.elapsed*60)%6===0){
      const near=g.race.pack.filter(b=>Math.hypot(b.x-c.position.x,b.z-c.position.z)<9)
      trace.push([i,c.position.x,c.position.z,c.angle,c.speed,input.steer,...near.flatMap(b=>[b.name,b.x,b.z,b.angle,b.speed])].map(n=>typeof n==='number'?+n.toFixed(2):n))
      if(trace.length>20)trace.shift()
     }
     c.step(input)
     top=Math.max(top,c.speed)
     if(c.speed<0&&lastSpeed>0)hits.push([ai.index,Math.round(c.position.x),Math.round(c.position.z)])
     lastSpeed=c.speed
     if(ai.index>i){i=ai.index;moving=g.race.elapsed}
     if(g.race.elapsed-moving>3.5)break
    }
    return {rank:g.race.place,elapsed:g.race.elapsed,m:g.race.progress.metres,trace:hits.length?trace:undefined,scan:j===0?g.scan:undefined,course,car:model.id,level,climate,i,top,hits,passed:g.race.progress.metres>=limit}
   },{course,j})
   if(!result.passed||result.hits.length)console.log(result.course,result.car,result.i,result.hits.slice(0,3))
   output.push(result)
   if(!result.passed)await shot('blocked-'+course+'-'+j,190)
   await page.evaluate(()=>window.__game.race.release())
  }
  await writeFile('checks/out/'+label+'/corner.json',JSON.stringify(output))
 }
},false,'?driver=1')
console.log({runs:output.length,blocked:output.filter(a=>!a.passed).length,contacts:output.filter(a=>a.hits.length).length})
assert(output.every(a=>a.passed&&a.top<=30.0001&&!a.hits.length))
