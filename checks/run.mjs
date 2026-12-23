import {chromium} from 'playwright'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {mkdir,writeFile,readdir,stat} from 'node:fs/promises'
import budgets from './budgets.json' with {type:'json'}
import {summarise} from './speed.ts'
const dir='checks/out/'+Date.now()
await mkdir(dir,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:5192,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}})
await server.listen()
const url=server.resolvedUrls.local[0]
const errors=[], reports=[]
async function bytes(root){
 let n=0
 for(const f of await readdir(root,{withFileTypes:true})){
  const path=root+'/'+f.name
  n+=f.isDirectory()?await bytes(path):(await stat(path)).size
 }
 return n
}
async function check(browser,backend){
 const page=await browser.contexts()[0].newPage()
 try{
 const cdp=await page.context().newCDPSession(page)
 const resize=(width,height)=>cdp.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false})
 await resize(1920,1080)
 page.on('console',m=>{if(m.type()==='error'){
  errors.push(m.text())
  if(errors.length===10)void page.close()
 }})
 page.on('pageerror',e=>errors.push(e.stack))
 page.on('requestfailed',r=>errors.push(r.url()+' '+r.failure().errorText))
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status())})
 await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort())
 if(backend==='webgl2')await page.route('**/start.json',r=>r.fulfill({contentType:'application/json',body:'invalid'}),{times:1})
 await page.goto(url+(backend==='webgl2'?'?webgl=1':''))
 if(backend==='webgl2')await page.getByRole('button',{name:'Retry'}).click({timeout:6000})
 await page.waitForFunction(()=>window.__game?.ready,null,{timeout:20000})
 const report=await page.evaluate(()=>{const g=window.__game;return {backend:g.backend,adapter:g.adapter,download:performance.getEntriesByType('resource').concat(performance.getEntriesByType('navigation')).reduce((n,e)=>n+e.transferSize,0)}})
 reports.push(report)
 assert.equal(report.backend,backend)
 assert.ok(report.adapter)
 assert.doesNotMatch(report.adapter,/unknown|swiftshader|software|llvmpipe|warp\b|basic render/i)
 assert.ok(report.download<=budgets.download,'download '+report.download)
 await page.screenshot({path:dir+'/'+backend+'.png'})
 if(backend==='webgpu'){
  await page.locator('#options').click()
  for(const quality of ['low','normal','high','ultra']){
   await page.locator('#quality').selectOption(quality)
   await page.waitForTimeout(140)
   assert.equal(await page.evaluate(()=>window.__game.prefs.quality),quality)
  }
  await page.reload()
  await page.waitForFunction(()=>window.__game?.ready)
  assert.equal(await page.evaluate(()=>window.__game.prefs.quality),'ultra')
  await page.evaluate(()=>window.__game.applyQuality('normal'))
  await page.locator('#play').click()
  await page.keyboard.down('w')
  await page.waitForFunction(()=>window.__game.player.car.speed>2)
  await page.keyboard.up('w')
  await page.screenshot({path:dir+'/driving.png'})
  await page.evaluate(()=>{window.__game.player.car.speed=0})
  await page.keyboard.press('m')
  await page.locator('#atlas').waitFor()
  await page.waitForTimeout(650)
  await page.screenshot({path:dir+'/map.png'})
  await page.locator('#plus').click()
  await page.mouse.click(720,450)
  await page.keyboard.press('m')
  await page.waitForFunction(()=>window.__game.state.screen==='drive')
  await page.evaluate(()=>window.__game.map.pin())
 }
 await resize(850,850)
 await page.waitForFunction(()=>window.__game.aspect===1)
 await resize(1920,1080)
 await page.waitForFunction(()=>Math.abs(window.__game.aspect-16/9)<0.001)
 if(backend==='webgpu'){
  const [frames]=await Promise.all([page.evaluate(()=>window.__game.benchmark()),(async()=>{
    await page.waitForTimeout(8000)
    await page.screenshot({path:dir+'/benchmark.png'})
   })()])
  Object.assign(report,summarise(frames))
  await writeFile(dir+'/frames.json',JSON.stringify(frames))
  report.memory=await page.evaluate(()=>performance.measureUserAgentSpecificMemory?Promise.race([performance.measureUserAgentSpecificMemory().then(x=>x.bytes),new Promise(r=>setTimeout(()=>r(performance.memory.usedJSHeapSize),3000))]):performance.memory.usedJSHeapSize)
  assert.ok(report.memory<budgets.memory)
 }
 } finally{await page.close()}
}
try{
 const connect=()=>chromium.connectOverCDP('http://127.0.0.1:9222',{timeout:6000})
 const browser=await connect().catch(e=>{console.warn(e.message);return connect()})
 try{
 await check(browser,'webgl2')
 await check(browser,'webgpu')
 reports[1].map=await bytes('public')
 assert.ok(reports[1].map<=budgets.map)
 assert.deepEqual(errors,[])
 assert.ok(reports[1].fps>=budgets.fps && reports[1].low1>budgets.low1,'PC frame budget')
 }finally{await browser.close()}
}finally{
 console.log(dir,reports,errors.length,errors.slice(0,3))
 await writeFile(dir+'/report.json',JSON.stringify({reports,errors},null,2))
 await server.close()
}
