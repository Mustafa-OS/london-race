import {chromium} from 'playwright'
import {createServer} from 'vite'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'

// Control only our new local-game tab. The helper deliberately leaves the
// owner's browser and all other tabs alone.
export async function visit(label,run,{query='',webgl=process.argv.includes('--gl')}={}){
 assert.match(label,/^[a-z0-9-]+$/i)
 const dir='checks/out/'+label
 await mkdir(dir,{recursive:true})
 const server=await createServer({server:{host:'127.0.0.1',port:5267,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}})
 await server.listen()
 const connect=()=>chromium.connectOverCDP('http://127.0.0.1:9222',{timeout:7000})
 const errors=[]
 let browser,page
 try{
  browser=await connect().catch(connect)
  page=await browser.contexts()[0].newPage()
  const cdp=await page.context().newCDPSession(page)
  await cdp.send('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,540))})
  page.on('pageerror',e=>errors.push(e.stack))
  page.on('requestfailed',r=>errors.push(r.url()))
  await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort())
  await page.goto(server.resolvedUrls.local[0]+'?'+(webgl?'webgl=1&':'')+query)
  await page.waitForFunction(()=>window.__game?.ready||document.querySelector('#load button'))
  assert.equal(await page.evaluate(()=>window.__game?.backend),webgl?'webgl2':'webgpu')
  if(query.includes('shots=1')){
   await page.evaluate(()=>{const g=window.__game;g.state.started=true;g.world.expand()})
  }else await page.locator('#play').click()
  await page.evaluate(async()=>{
   const g=window.__game
   await g.world.settled()
   await g.streamed()
  })
  const snap=async(name,delay=0)=>{
   if(delay)await page.waitForTimeout(delay)
   await page.screenshot({path:dir+'/'+name+'.jpg',quality:96})
   console.log(name)
  }
  const press=key=>page.keyboard.press(key)
  await run({page,cdp,dir,snap,press})
  assert.deepEqual(errors,[])
 }catch(e){
  console.error(errors.slice(0,4))
  if(page&&!page.isClosed()){
   await page.screenshot({path:dir+'/failure.jpg',quality:96,timeout:5000}).catch(()=>{})
   console.error(await page.evaluate(()=>{
    const g=window.__game
    if(!g?.ready)return document.querySelector('#load')?.innerText
    return {state:g.state,mode:g.player.mode,position:g.player.car.position.toArray(),near:document.querySelector('#nearby')?.innerText,walking:g.player.walking}
   }).catch(()=>{}))
  }
  throw e
 }finally{
  await page?.close()
  await browser?.close()
  await server.close()
 }
}
