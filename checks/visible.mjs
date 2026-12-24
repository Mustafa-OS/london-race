// Visible Chrome, same real clock and fixed inputs as a race. Never use the offscreen benchmark here.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {summarise} from './speed.ts'
const [label='profile',course='3',limit='0']=process.argv.slice(2)
assert.match(label,/^[a-zA-Z0-9-]+$/)
const dir='checks/out/'+label
await mkdir(dir,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:5247,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}})
await server.listen()
const connect=()=>chromium.connectOverCDP('http://127.0.0.1:9222',{timeout:7000})
const browser=await connect().catch(connect)
const page=await browser.contexts()[0].newPage()
const errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
page.on('pageerror',e=>errors.push(e.message))
page.on('requestfailed',r=>errors.push(r.url()))
try{
 const {driveRound}=await server.ssrLoadModule('/checks/drivers/survey.ts')
 const {rounds:courses}=await server.ssrLoadModule('/src/game/rounds.ts')
 const race=courses[+course-1]
 const {inputs,complete}=driveRound(+course-1,0,.35,[],true)
 assert.ok(complete)
 // Drive through the timing line, including the last car length.
 for(let i=0;i<18;i++)inputs.push({...inputs.at(-1),steer:0,throttle:1,brake:0})
 const session=await page.context().newCDPSession(page)
 await session.send('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false})
 await page.addInitScript(()=>{
  const storage=new Map([['lr.chassis','kestrel'],['lr.weather','sunset']])
  Storage.prototype.getItem=k=>storage.get(k)??null
  Storage.prototype.setItem=(k,v)=>{storage.set(k,v)}
 })
 await page.goto(server.resolvedUrls.local[0]+'?driver=1')
 await page.waitForFunction(()=>window.__game?.ready)
 const info=await page.evaluate(()=>{
  const g=window.__game
  g.applyQuality('normal')
  return {gpu:g.adapter,api:g.backend,width:document.querySelector('#game').width,height:document.querySelector('#game').height,
   transfer:performance.getEntriesByType('resource').reduce((s,r)=>s+r.transferSize,0)}
 })
 console.log(race,info,inputs.length)
 assert.deepEqual([info.api,info.width,info.height],['webgpu',1920,1080])
 await page.locator('#play').click()
 await page.keyboard.press('m')
 await page.locator('#races').click()
 await page.locator('#courseList button').nth(+course-1).click()
 await page.locator('#jump').click()
 await page.waitForFunction(()=>window.__game.race.elapsed<0)
 const trace=process.argv.includes('--cpu')
 let epoch=0
 if(trace){
  await session.send('Profiler.enable')
  await session.send('Profiler.setSamplingInterval',{interval:500})
  epoch=await page.evaluate(()=>performance.now())
  await session.send('Profiler.start')
 }
 const run=await page.evaluate(async({inputs,limit})=>{
  const g=window.__game,w=g.world,c=g.player.car
  g.testInputs.push(...inputs)
  const frames=[],tasks=[],samples=[]
  const observer=new PerformanceObserver(list=>{
   for(const e of list.getEntries())tasks.push([e.startTime,e.duration])
  })
  observer.observe({entryTypes:['longtask']})
  let last=0,prev=0,hidden=false
  const start=performance.now()
  do{
   const stamp=await new Promise(requestAnimationFrame)
   const now=performance.now()
   if(document.hidden)hidden=true
   if(now-start>1000*(inputs.length/60+70))throw Error('Visible run timed out on '+g.state.screen)
   if(frames.length&&g.race.elapsed<frames.at(-1)[9]-.5)throw Error('Race was restarted during measurement')
   if(g.race.elapsed<0)continue
   if(last){
    const ms=now-last
    frames.push([now,ms,stamp-prev,c.position.x,c.position.z,w.active,w.queue.length,w.pending.size,w.drawn.size,g.race.elapsed])
    if(frames.length%60===1)samples.push({...g.stats(),time:now,heap:performance.memory?.usedJSHeapSize})
   }
   last=now;prev=stamp
   if(limit>0&&g.race.elapsed>=limit)break
  }while(g.state.screen!=='finish'&&g.race.elapsed<inputs.length/60+15)
  observer.disconnect()
  return {frames,tasks,hidden,samples,end:g.state.screen,elapsed:g.race.elapsed,remaining:g.testInputs.length}
 },{inputs,limit:+limit})
 if(trace){
  const {profile}=await session.send('Profiler.stop')
  await session.send('Profiler.disable')
  await writeFile(dir+'/cpu.json',JSON.stringify({epoch,profile}))
 }
 const {frames,samples,tasks,hidden,end,elapsed,remaining}=run
 const avg=a=>a.length?summarise(a):null
 const ms=frames.map(f=>f[1])
 const stats={...info,hidden,end,elapsed,remaining,callbacks:avg(ms),stamps:avg(frames.map(f=>f[2])),
  slow:ms.filter(t=>t>22.22).length,dropped:ms.filter(t=>t>25).length,streaming:frames.filter(f=>f[1]>25&&(f[5]||f[6]||f[7])).length,
  longTasks:tasks.length,peakGpu:Math.max(...samples.map(s=>s.gpu)),peakHeap:Math.max(...samples.map(s=>s.heap)),
  worst:[...frames].sort((a,b)=>b[1]-a[1]).slice(0,10).map(f=>f.map(Math.round))}
 console.log(stats)
 await writeFile(dir+'/profile.json',JSON.stringify({stats,...run,errors}))
 await page.screenshot({path:dir+'/end.png'})
 assert.ok(!hidden)
 if(!+limit)assert.equal(end,'finish')
 assert.deepEqual(errors,[])
}finally{
 console.log(errors.slice(0,3))
 await page.close();await browser.close();await server.close()
}
