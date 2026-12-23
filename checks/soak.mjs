import {chromium} from 'playwright'
import {createServer} from 'vite'
import {writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {summarise} from './speed.ts'
import budgets from './budgets.json' with {type:'json'}
const quick=process.argv.includes('--accelerate')
const label=process.argv.find(a=>a.startsWith('--label='))?.slice(8)
if(label)assert.match(label,/^[a-zA-Z0-9-]+$/)
const dir='checks/out/'+(label??(quick?(process.argv.includes('--final')?'final-drive':'simulation'):'soak'))
const server=await createServer({server:{host:'127.0.0.1',port:5220,hmr:false,headers:{
 'Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp'
}},optimizeDeps:{noDiscovery:true,include:[]}})
await mkdir(dir,{recursive:true})
await server.listen()
const connect=()=>chromium.connectOverCDP('http://127.0.0.1:9222',{timeout:6000})
const browser=await connect().catch(connect)
const page=await browser.contexts()[0].newPage()
const errors=[],reports=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
page.on('requestfailed',r=>errors.push(r.url()))
page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
const session=await page.context().newCDPSession(page)
try{
 await session.send('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false})
 await page.goto(server.resolvedUrls.local[0]+'?driver=1')
 await page.waitForFunction(()=>window.__game?.ready)
 await page.locator('#play').click()
 await page.evaluate(async fast=>{
  const g=window.__game,w=g.world,c=g.player.car
  const graph=await g.map.getRoads()
  const {randomDrive}=await import('/checks/drivers/random.mjs')
  const driver=randomDrive(c,graph.graph.nodes),metrics=driver.metrics
  const t0=performance.now()
  const memory=[]
  async function sample(){
   if(performance.measureUserAgentSpecificMemory)try{
    const result=await performance.measureUserAgentSpecificMemory()
    memory.push(result.bytes)
   }catch{}
  }
  g.applyQuality('normal')
  g.prefs.sound=false
  g.pace=fast?5:1
  let active=false
  g.testInputs.shift=()=>active&&driver.count<3600?driver.input():undefined
  g.leg=async i=>{
   active=false
   const {a,b,mode,angle}=driver.next(i)
   g.state.screen='loading'
   w.update({x:a,z:b},{x:0,z:0})
   await w.settled()
   c.position.copy(w.safeSpotNear(a,b))
   c.angle=angle
   g.player.use(mode);g.state.screen='drive'
   active=true
   if(i%4===0)void sample()
   const begin=performance.now(),frames=[]
   let last=0,hidden=false
   while(driver.count<3600){
    await new Promise(requestAnimationFrame)
    if(!fast){
     const now=performance.now()
     if(last)frames.push(now-last)
     if(document.hidden)hidden=true
     last=now
    }
    // The optional replay steps identical controls between frames. The default soak stays real time.
    if(fast)for(let j=0;j<9&&driver.count<3595;j++)g.player.update(5/60)
    if(performance.now()-begin>110000)throw Error('simulation stopped on '+g.state.screen+' step '+driver.count)
   }
   active=false
   if(fast)await w.settled()
   metrics.falls=c.falls
   return {...metrics,mode,frames,hidden,start:[a,b],position:c.position.toArray(),seconds:(performance.now()-t0)/1000,
    browser:memory.at(-1),...g.stats(),tiles:w.loaded.size}
  }
 },quick)
 for(let i=0;i<60;i++){
  const {frames,...stats}=await page.evaluate(i=>window.__game.leg(i),i)
  if(frames.length)stats.visible=summarise(frames)
  const heap=await session.send('Runtime.getHeapUsage')
  const record={...stats,js:heap.usedSize,buffers:heap.backingStorageSize,dom:heap.embedderHeapUsedSize}
  reports.push(record)
  if(i%10===0||i===59){
   console.log(i+1,record)
   await page.screenshot({path:dir+'/leg-'+i+'.png'})
  }
  if(label&&!quick)await page.screenshot({path:dir+'/street-'+String(i).padStart(2,'0')+'.jpg',quality:94})
  await writeFile(dir+'/summary.json',JSON.stringify({reports,errors},null,2))
  assert.deepEqual(errors,[])
  assert.ok(record.maxSpeed<=30)
  assert.ok((record.browser||record.js+record.buffers+record.dom)<budgets.memory)
  assert.ok(record.tiles<90)
 }
 assert.equal(reports.at(-1).ticks,216000)
 if(!quick)assert.ok(reports.at(-1).seconds>=3600)
 if(quick){
  const mean=rows=>rows.reduce((n,r)=>n+r.buffers,0)/rows.length
  assert.ok(mean(reports.slice(-12))-mean(reports.slice(12,24))<120e6,'tile buffers still growing')
 }
}finally{
 await page.close();await browser.close();await server.close()
}
