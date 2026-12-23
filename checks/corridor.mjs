// Real-time weight and hitch check down the measured Jermyn alignment.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {summarise} from './speed.ts'
const [label,mode='bike',pace='9']=process.argv.slice(2)
assert.match(label,/^[a-zA-Z0-9-]+$/)
const dir='checks/out/'+label
await mkdir(dir,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:5247,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}})
await server.listen()
const connect=()=>chromium.connectOverCDP('http://127.0.0.1:9222',{timeout:7000})
const browser=await connect().catch(connect)
const page=await browser.contexts()[0].newPage()
const errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,350))})
page.on('pageerror',e=>errors.push(e.message))
page.on('requestfailed',r=>errors.push(r.url()))
const park=process.argv.includes('--park')
const line=park?[[-3186,-1124],[-3186,-578]]:[[-927.9,-921.9],[-938,-916.9],[-988.3,-888.7],[-994.7,-884.1],[-1003.6,-877.5],[-1059.7,-845.6],[-1075.3,-836.7],[-1089.9,-828.6],[-1137.8,-801.9],[-1197.1,-767],[-1199.8,-765.5],[-1204.6,-762.9],[-1235.9,-745.8],[-1260.3,-732],[-1310,-702.3],[-1313.3,-699.6],[-1316.3,-696.1]]
try{
 const {trace}=await server.ssrLoadModule('/checks/drivers/driver.ts')
 const session=await page.context().newCDPSession(page)
 await session.send('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false})
 await page.goto(server.resolvedUrls.local[0]+'?driver=1'+(process.argv.includes('--gl')?'&webgl=1':''))
 await page.waitForFunction(()=>window.__game?.ready)
 await page.locator('#play').click()
 const info=await page.evaluate(async({p,mode,park})=>{
  const g=window.__game,w=g.world,c=g.player.car
  g.applyQuality('normal')
  c.position.set(p[0],17.3,p[1]);c.angle=park?Math.PI:2.074
  w.update(c.position,c.velocity)
  await w.settled();await g.streamed()
  c.position.y=w.heightAt(...p)
  g.player.use(mode)
  for(let i=0;i<45;i++)await new Promise(requestAnimationFrame)
  return {gpu:g.adapter,api:g.backend,width:document.querySelector('#game').width,height:document.querySelector('#game').height}
 },{p:line[0],mode,park})
 assert.deepEqual([info.width,info.height],[1920,1080])
 await page.screenshot({path:dir+'/start.jpg',quality:96})
 const profile=process.argv.includes('--cpu')
 let epoch=0
 if(profile){
  await session.send('Profiler.enable')
  await session.send('Profiler.setSamplingInterval',{interval:500})
  epoch=await page.evaluate(()=>performance.now())
  await session.send('Profiler.start')
 }
 const run=await page.evaluate(async({pts,pace})=>{
  const g=window.__game,c=g.player.car,w=g.world
  const frames=[],tasks=[],samples=[]
  const observer=new PerformanceObserver(list=>{
   for(const e of list.getEntries())tasks.push([e.startTime,e.duration])
  })
  observer.observe({entryTypes:['longtask']})
  let last=0,prev=0,hidden=false,i=0,drift=0,furthest=0
  const dist=([x,z])=>Math.hypot(c.position.x-x,c.position.z-z)
  const start=performance.now()
  while(i<pts.length-9&&performance.now()-start<125000){
   const stamp=await new Promise(requestAnimationFrame)
   const now=performance.now()
   if(document.hidden)hidden=true
   for(let j=i+1;j<Math.min(i+14,pts.length);j++)if(dist(pts[j])<dist(pts[i]))i=j
   const [x,z]=pts[Math.min(pts.length-1,i+6)]
   const a=c.angle-Math.atan2(c.position.x-x,c.position.z-z)
   while(g.testInputs.length<2)g.testInputs.push({throttle:+(c.speed<pace),brake:+(c.speed>pace+1),handbrake:false,steer:Math.min(1,Math.max(-1,5*Math.atan2(Math.sin(a),Math.cos(a))))})
   furthest=Math.max(furthest,dist(pts[i]))
   if(last){
    frames.push([now,now-last,stamp-prev,c.position.x,c.position.z,w.active,w.queue.length,w.pending.size,w.drawn.size,i])
    if(frames.length%60===1)samples.push({...g.stats(),time:now,heap:performance.memory?.usedJSHeapSize})
   }
   last=now;prev=stamp
  }
  c.speed=c.steer=0;g.testInputs.length=0
  observer.disconnect()
  return {frames,tasks,hidden,samples,elapsed:(performance.now()-start)/1e3,i,furthest,falls:c.falls}
 },{pts:trace(line),pace:+pace})
 if(profile){
  const {profile}=await session.send('Profiler.stop')
  await session.send('Profiler.disable')
  await writeFile(dir+'/cpu.json',JSON.stringify({epoch,profile}))
 }
 const {frames,samples,tasks,hidden,elapsed,i,furthest,falls}=run
 const ms=frames.map(f=>f[1])
 const stats={...info,mode,hidden,elapsed,i,furthest,falls,callbacks:summarise(ms),stamps:summarise(frames.map(f=>f[2])),
  slow:ms.filter(t=>t>22.22).length,dropped:ms.filter(t=>t>25).length,streaming:frames.filter(f=>f[1]>25&&(f[5]||f[6]||f[7])).length,
  longTasks:tasks.length,peakGpu:Math.max(...samples.map(s=>s.gpu)),peakHeap:Math.max(...samples.map(s=>s.heap)),
  worst:[...frames].sort((a,b)=>b[1]-a[1]).slice(0,5).map(f=>f.map(Math.round))}
 console.log(stats)
 await writeFile(dir+'/profile.json',JSON.stringify({stats,...run,errors}))
 await page.screenshot({path:dir+'/end.jpg',quality:96})
 assert.ok(!hidden&&falls===0&&i>408&&furthest<2.2)
 assert.deepEqual(errors,[])
}finally{
 console.log(errors.slice(0,3))
 await page.close();await browser.close();await server.close()
}
