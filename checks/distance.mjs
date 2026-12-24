// Real time at the browser's refresh rate. Only feed the normal fixed-step
// throttle, brake and steering inputs. Follow the actual car, including bumps.
import {inspect} from './paddock.mjs'
import {summarise} from './speed.ts'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const [label,order='1,2',models='1',climate='default',plan='',variant='']=process.argv.slice(2)
const numbers=value=>value.split(',').map(n=>Number(n)-1)
const output=[]
const wave=variant.match(/wave(\d+)/)?.[1]
const climates=['sunset','clear','shower','midnight','shifting']
if(variant.includes('seasons'))climates.push('sunshower','fog')
const turns=plan?plan.split(',').map(Number):[]
await inspect(label,async(page,shot)=>{
 if(variant.includes('action'))await page.exposeFunction('cornerView',id=>shot(id,0))
 if(variant.includes('profile'))await page.evaluate(()=>{
  // Correlate first-use uploads and shader work with visible missed frames.
  const g=window.__game
  g.probe=[]
  const backend=g.r.backend,create=backend.createRenderPipeline
  backend.createRenderPipeline=function(...args){
   const {object:o,material:m,context}=args[0]
   g.probe.push([g.race.elapsed.toFixed(3),'compile',o.name,o.parent?.name,m.name,m.type,context?.sampleCount,!!args[1]])
   return create.apply(this,args)
  }
  const instrument=(object,method,detail)=> {
   const original=object[method]
   object[method]=function(...args){
    const stamp=performance.now(),out=original.apply(this,args)
    const cost=performance.now()-stamp
    if(cost>3||method==='createRenderPipeline')g.probe.push([g.race.elapsed.toFixed(3),method,Math.round(cost),detail?.(args[0])])
    return out
   }
  }
  instrument(GPUDevice.prototype,'createRenderPipeline',p=>p.label)
  instrument(GPUDevice.prototype,'createBuffer',p=>p.size)
  instrument(GPUDevice.prototype,'createShaderModule',p=>p.label)
  instrument(GPUQueue.prototype,'submit')
  instrument(g.race,'tick')
  instrument(g.player,'update')
 })
 const settings=await page.evaluate(async()=>{
  const g=window.__game
  g.applyQuality('normal')
  g.prefs.sound=false
  const {rounds,coursePath,racePath,survey}=await import('/src/game/rounds.ts')
  const {garage}=await import('/src/game/garage.ts')
  const {pilot}=await import('/checks/drivers/pilot.ts')
  g.test={rounds,coursePath,racePath,survey,garage,pilot}
  // Keep all automated scores in memory and away from personal records.
  const scores=new Map(),read=Storage.prototype.getItem,save=Storage.prototype.setItem
  Storage.prototype.getItem=function(k){return k.startsWith('lr.sprint.')?scores.get(k)??null:read.call(this,k)}
  Storage.prototype.setItem=function(k,v){return k.startsWith('lr.sprint.')?scores.set(k,v):save.call(this,k,v)}
  return [g.backend,document.querySelector('#game').width,document.querySelector('#game').height]
 })
 assert.deepEqual(settings,['webgpu',1920,1080])
 await page.click('#competition')
 for(const base of numbers(models))for(const index of numbers(order)){
  const model=wave===undefined?base:(base+5*index+(+wave))%12
  const level=wave===undefined?variant.match(/level([0-3])/)?.[1]:String((index+(+wave)+Math.floor(+wave/12))%(variant.includes('field')?3:4))
  const sky=climate==='varied'?climates[(index*3+Number(wave??0)+Math.floor(+wave/5))%climates.length]:climate
  const args=plan==='paced'?[level==='2'?58:level==='1'?38:level==='0'?26:65,.39,level==='0'?1.26:1.53]:turns
  const name=(model+1)+'-'+(index+1)
  if(output.length){
   const state=await page.evaluate(()=>window.__game.state.screen)
   if(state==='finish')await page.click('#resultsGrid')
   else{
    if(state==='drive')await page.keyboard.press('Escape')
    if(await page.locator('#resume').isVisible())await page.click('#resume + button')
    await page.keyboard.press('t')
   }
  }
  const details=await page.evaluate(async({index,model,args,climate,boost,grading,variantLimit})=>{
   const g=window.__game
   const {rounds,garage,survey,pilot,racePath,coursePath}=g.test
   if(climate!=='default')g.climate.set(climate,true)
   const r=rounds[index]
   if(g.player.design.id!==garage[model].id)await g.player.select(garage[model])
   const line=survey(racePath(coursePath((await g.map.getRoads()).surface(),r),r.laps))
   const ai=pilot(line,g.player.car,...args)
   if(window.cornerView){
    const {signsFor}=await import('/src/render/bends.ts')
    g.test.views=[76,...signsFor(line).filter(n=>n.i>153).slice(0,3).map(n=>line.metres[n.i]-29),line.total-32]
   }
   const seams={3:[486.66,-544.28],6:[3245.3,-835.9],8:[-1979.7,-249.9]}
   if(grading&&index in seams){
    const [x,z]=seams[index]
    const gap=i=>Math.hypot(line.at(i)[0]-x,line.at(i)[1]-z)
    const closest=line.points.reduce((best,_,i)=>gap(i)<gap(best)?i:best,0)
    const mark=line.metres[closest]
    g.test.views=[mark-26,mark-4,mark+13]
   }
   g.test.ai=ai
   g.driver.control=()=>{
    const input=ai.control()
    if(boost&&Math.abs(input.steer)<.49&&g.player.car.speed<(variantLimit))input.boost=true
    return input
   }
   return {track:r.name,car:g.player.design.id,metres:Math.round(line.total),par:r.par,climate,args}
  },{index,model,args,climate:sky,variantLimit:variant.includes('hold')?31:26,boost:variant.includes('boost'),grading:variant.includes('grade')})
  await page.locator('#rounds button').nth(index).click()
  if(level!==undefined)await page.locator('#raceType button').nth(+level).click()
  await page.click('#launch')
  await page.waitForFunction(()=>window.__game.race.elapsed<0&&window.__game.state.screen==='drive',null,{timeout:60000})
  console.log(name,details.track,details.car,new Date().toISOString())
  if(variant.includes('pictures'))await shot(name+'-start',1450)
  const result=await page.evaluate(async({par,name})=>{
   const g=window.__game,c=g.player.car,race=g.race,ai=g.test.ai
   const frames=[],samples=[],contacts=[],stalls=[],tasks=[],ranks=[],gaps=[],suspension=[]
   const observer=new PerformanceObserver(list=>{for(const e of list.getEntries())tasks.push([Math.round(e.startTime),Math.round(e.duration)])})
   observer.observe({entryTypes:['longtask']})
   let collected=0,bursts=0,boostTime=0,activeBoost=false,opposition=0
   let stateChanges=0,over=0,peakStep=0,lastY=c.position.y,garage=0
   let last=0,before=0,next=0,progress=0,moving=0,hidden=false,reason=''
   if(g.probe)g.probe.length=0
   const start=performance.now(),falls=c.falls
   while(g.state.screen!=='finish'){
    const now=await new Promise(requestAnimationFrame)
    if(document.hidden)hidden=true
    if(now-start>(par*1.7+25)*1000){reason='timeout';break}
    if(g.state.screen!=='drive'&&g.state.screen!=='finish'){reason=g.state.screen;break}
    if(race.elapsed<0)continue
    if(g.test.views?.length&&race.progress.metres>=g.test.views[0]){
     const mark=g.test.views.shift()
     void window.cornerView(name+'-at-'+Math.round(mark))
    }
    if(last)frames.push(now-last)
    if(last&&now-last>34)stalls.push([+race.elapsed.toFixed(2),Math.round(now-last),race.progress.index])
    if(Math.abs(c.position.y-lastY)>.4)stateChanges++
    if(g.probe&&Math.abs(c.position.y-lastY)>.15)g.probe.push([race.elapsed,'step',lastY,...c.position.toArray()])
    peakStep=Math.max(peakStep,Math.abs(c.position.y-lastY))
    lastY=c.position.y
    collected=Math.max(collected,c.boost.collected)
    if(c.boost.intensity>.15){
     if(!activeBoost)bursts++
     activeBoost=true
     if(last)boostTime+=(now-last)*.001
    }else activeBoost=false
    opposition=Math.max(opposition,race.pack.length)
    over=Math.max(over,Math.abs(c.speed))
    if(race.pack?.some(r=>r.speed>30.0001))garage++
    const p=c.position.toArray().map(n=>+n.toFixed(2))
    if(c.speed<0&&before>0)contacts.push([+race.elapsed.toFixed(2),ai.index,...p])
    before=c.speed;last=now
    if(race.elapsed>next){
     samples.push([+race.elapsed.toFixed(2),ai.index,race.progress.index,...p,+c.speed.toFixed(2),g.stats().gpu])
     if(race.pack?.length){
      ranks.push(race.place)
      gaps.push(race.pack.map(a=>+(a.metres-race.progress.metres).toFixed(2)))
     }
     suspension.push([+c.longitudinal.toFixed(2),+c.lateral.toFixed(2)])
     next+=.5
    }
    if(ai.index>progress){moving=race.elapsed;progress=ai.index}
    if(race.elapsed-moving>3.5||contacts.length>8||c.falls>falls){reason='blocked';break}
    if(ai.index-race.progress.index>34){reason='missed gate';break}
   }
   observer.disconnect()
   g.driver.control=undefined
   return {probe:g.probe,reason,collected,bursts,boostTime,opposition,finished:g.state.screen==='finish',hidden,time:race.elapsed,frames,samples,contacts,stalls,tasks,
    verticalSteps:stateChanges,peakStep,over,garage,falls:c.falls-falls,ranks,gaps,suspension,screen:g.state.screen,rank:race.place,metresDriven:Math.round(race.progress.metres),gates:race.progress.passed}
  },{par:details.par,name})
  const {frames,samples,stalls,tasks,ranks,gaps,suspension,probe,...brief}=result
  const rates=summarise(frames)
  const record={...details,level,...brief,fps:+rates.fps.toFixed(2),low1:+rates.low1.toFixed(2),changes:ranks.filter((p,i)=>i&&ranks[i-1]!==p).length,hitches:stalls.length,slowest:Math.max(...frames),end:samples.at(-1)}
  console.log(JSON.stringify(record))
  output.push(record)
  await writeFile('checks/out/'+label+'/'+name+'.json',JSON.stringify({...result,...details}))
  await writeFile('checks/out/'+label+'/runs.json',JSON.stringify(output,null,1))
  if(!result.finished||variant.includes('pictures'))await shot(name+'-end',490)
  if(result.finished){
   assert.equal(await page.locator('#sectors span').count(),await page.evaluate(()=>3*window.__game.race.current.laps))
   assert.equal(await page.locator('#standings>div').count(),level==='3'?0:8)
   if(variant.includes('swap')&&output.length===1){
    await page.click('#resultsGrid')
    await page.click('#changeCar')
    await page.waitForSelector('#garage:visible',{timeout:4000})
    await page.click('#next')
    await page.click('#confirm')
    await page.click('#leaveGrid')
    await page.waitForSelector('[data-view=finish]:visible')
   }
  }
 }
},false,'?driver=1'+(variant.includes('profile')?'&profile=1':''))
if(variant.includes('boost'))assert(output.every(r=>r.collected>0&&r.bursts>0&&r.opposition===(r.level==='3'?0:7)))
assert(output.every(r=>r.finished&&!r.hidden&&!r.falls&&!r.contacts.length&&r.over<=30.0001&&!r.garage))
