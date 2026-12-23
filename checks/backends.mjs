// Exercise post-Play resources on both renderers. Do not rely on a title-screen
// fallback check for async materials and streamed map geometry.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import budgets from './budgets.json' with {type:'json'}
const label=process.argv[2]||'backends'
assert.match(label,/^[a-z0-9-]+$/i)
const dir='checks/out/'+label
await mkdir(dir,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:5259,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}})
await server.listen()
const connect=()=>chromium.connectOverCDP('http://127.0.0.1:9222',{timeout:7000})
const browser=await connect().catch(connect),errors=[],reports=[]
try{
 for(const api of ['webgl2','webgpu']){
  const page=await browser.contexts()[0].newPage()
  try{
   const session=await page.context().newCDPSession(page)
   await session.send('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false})
   const art=new Set()
   page.on('request',q=>{if(q.url().includes('/materials/'))art.add(q.url())})
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
   page.on('pageerror',e=>errors.push(e.message))
   page.on('requestfailed',r=>errors.push(r.url()))
   await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort())
   await page.goto(server.resolvedUrls.local[0]+(api==='webgl2'?'?webgl=1':''))
   await page.waitForFunction(()=>window.__game?.ready)
   const opening=await page.evaluate(()=>{
    const g=window.__game
    g.applyQuality('normal')
    return {api:g.backend,adapter:g.adapter,bytes:performance.getEntriesByType('navigation').concat(performance.getEntriesByType('resource')).reduce((s,e)=>s+e.transferSize,0)}
   })
   assert.equal(opening.api,api)
   assert.ok(opening.bytes<budgets.download)
   assert.equal(art.size,0)
   await page.locator('#play').click()
   await page.evaluate(async()=>{
    const g=window.__game
    await g.world.settled()
    if(g.streamed)await g.streamed()
   })
   await page.keyboard.down('w')
   await page.waitForFunction(()=>window.__game.player.car.speed>15)
   await page.keyboard.up('w')
   await page.screenshot({path:dir+'/'+api+'-drive.jpg',quality:96})
   await page.evaluate(async()=>{
    const g=window.__game
    const {arrive}=await import('/src/game/travel.ts')
    g.state.screen='loading'
    await arrive(g.player.car,g.world.places.landmarks['Piccadilly Circus'])
    g.player.use('hatch')
    g.state.screen='drive'
   })
   await page.waitForTimeout(1400)
   await page.screenshot({path:dir+'/'+api+'-arrival.jpg',quality:96})
   const result={...opening,art:art.size,...await page.evaluate(()=>({screen:window.__game.state.screen,bounds:window.__game.world.group.children.length}))}
   reports.push(result)
   console.log(result)
   assert.ok(result.art>=54,'Missing streamed PBR channels')
   assert.equal(result.screen,'drive')
   assert.ok(result.bounds>1)
   assert.deepEqual(errors,[])
  }finally{await page.close()}
 }
}finally{
 console.log(errors.slice(0,3))
 await writeFile(dir+'/results.json',JSON.stringify({reports,errors},null,2))
 await browser.close();await server.close()
}
