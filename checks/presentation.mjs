import {inspect} from './paddock.mjs'
import {summarise} from './speed.ts'
import {writeFile} from 'node:fs/promises'
const [label='presentation',quality='normal']=process.argv.slice(2)
await inspect(label,async(page,shot)=>{
 await page.evaluate(q=>{
  const g=window.__game
  g.applyQuality(q)
  const log=g.presentTrace={start:performance.now(),frames:[],work:[],tasks:[]}
  const stamp=()=>Math.round(performance.now()-log.start)
  if(typeof PerformanceObserver!=='undefined'){
   const observer=new PerformanceObserver(records=>{
    for(const entry of records.getEntries())log.tasks.push([Math.round(entry.startTime-log.start),Math.round(entry.duration),entry.name])
   })
   observer.observe({entryTypes:['longtask']})
  }
  const attach=(object,key,info,limit=2)=>{
   const call=object[key]
   object[key]=function(...args){
    const then=performance.now(),value=call.apply(this,args)
    if(performance.now()-then>limit)log.work.push([stamp(),key,+(performance.now()-then).toFixed(2),info?.(...args)])
    return value
   }
  }
  attach(g.r.backend,'createRenderPipeline',(o,promise)=>[o.object.name,o.object.parent?.name,o.material.name,o.material.type,!!promise],-1)
  for(const k of ['createShaderModule','createBindGroup','createRenderPipeline','createBuffer'])attach(GPUDevice.prototype,k,d=>d.label)
  for(const k of ['submit','writeBuffer','writeTexture','copyExternalImageToTexture'])attach(GPUQueue.prototype,k)
  attach(g.r,'render')
  attach(g.life,'update')
  attach(g.player,'update')
 },quality)
 await shot('title')
 await page.click('#play')
 await page.evaluate(()=>window.__game.world.settled())
 await page.keyboard.down('w')
 const report=await page.evaluate(async()=>{
  const g=window.__game,log=g.presentTrace
  let last=performance.now(),prev=0
  log.begin=last-log.start
  while(last-log.start-log.begin<9500){
   const raf=await new Promise(requestAnimationFrame)
   const now=performance.now()
   log.frames.push([+(now-log.start).toFixed(2),+(now-last).toFixed(2),+(raf-prev).toFixed(2),+(now-raf).toFixed(2),g.world.loaded.size])
   last=now;prev=raf
  }
  return log
 })
 await page.keyboard.up('w')
 await shot('drive')
 await writeFile('checks/out/'+label+'/timings.json',JSON.stringify(report))
 for(const [a,b] of [[800,6000],[6000,9400]]){
  const frames=report.frames.filter(([t])=>t-report.begin>a&&t-report.begin<b)
  console.log(a,summarise(frames.map(r=>r[1])),summarise(frames.map(r=>r[2])))
 }
 console.log('begin',report.begin,'tasks',report.tasks.slice(-4),'longest intervals',report.frames.filter(r=>r[0]>report.begin+800).sort((a,b)=>b[1]-a[1]).slice(0,4))
},false,'?profile=1')
