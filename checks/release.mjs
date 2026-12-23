import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {summarise} from './speed.ts'
import budgets from './budgets.json' with {type:'json'}
const server=await preview({preview:{host:'127.0.0.1',port:5225}})
const dir='checks/out/release'
await mkdir(dir,{recursive:true})
const connect=()=>chromium.connectOverCDP('http://127.0.0.1:9222',{timeout:6000})
const browser=await connect().catch(connect)
const page=await browser.contexts()[0].newPage()
const errors=[],reports=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
page.on('requestfailed',r=>errors.push(r.url()))
page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort())
try{
 const session=await page.context().newCDPSession(page)
 for(const [quality,width,height] of [['normal',1920,1080],['ultra',2560,1440]]){
  await session.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false})
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(()=>window.__game?.ready)
  const info=await page.evaluate(q=>{
   const game=window.__game
   game.applyQuality(q)
   const canvas=document.querySelector('#game')
   return {backend:game.backend,adapter:game.adapter,quality:q,width:canvas.width,height:canvas.height,
    transfer:performance.getEntriesByType('resource').concat(performance.getEntriesByType('navigation')).reduce((s,e)=>s+e.transferSize,0)}
  },quality)
  assert.equal(info.width,width);assert.equal(info.height,height)
  assert.equal(info.backend,'webgpu')
  assert.ok(info.transfer<=budgets.download)
  await page.screenshot({path:dir+'/'+quality+'-title.png'})
  await page.locator('#play').click()
  await page.evaluate(()=>window.__game.world.settled())
  await page.keyboard.down('w')
  const times=await page.evaluate(async()=>{
   const elapsed=[]
   let last=performance.now(),start=last
   while(last-start<6000){
    await new Promise(requestAnimationFrame)
    const now=performance.now()
    if(last-start>800)elapsed.push(now-last)
    last=now
   }
   return elapsed
  })
  await page.keyboard.up('w')
  await page.screenshot({path:dir+'/'+quality+'-drive.png'})
  await page.evaluate(()=>{window.__game.player.car.speed=0})
  const throughput=summarise(await page.evaluate(()=>window.__game.benchmark()))
  const result={...info,presentation:summarise(times),throughput}
  reports.push(result)
  console.log(result)
  assert.ok(throughput.fps>=(quality==='ultra'?60:budgets.fps))
  if(quality==='normal')assert.ok(throughput.low1>budgets.low1)
  assert.deepEqual(errors,[])
 }
}finally{
 await writeFile(dir+'/report.json',JSON.stringify({reports,errors},null,2))
 await page.close();await browser.close();await server.close()
}
