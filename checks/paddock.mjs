import {chromium} from 'playwright'
import {createServer} from 'vite'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
export async function inspect(label,action,production=false,options=''){
 assert.match(label,/^[\w-]+$/)
 const dir='checks/out/'+label
 await mkdir(dir,{recursive:true})
 const server=production?null:await createServer({server:{host:'127.0.0.1',port:5249,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}})
 await server?.listen()
 const connect=()=>chromium.connectOverCDP('http://127.0.0.1:9222',{timeout:8000})
 const browser=await connect().catch(connect)
 const page=await browser.contexts()[0].newPage()
 const errors=[]
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))})
 page.on('pageerror',e=>errors.push(e.stack))
 try{
  const session=await page.context().newCDPSession(page)
  await session.send('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false})
  await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort())
  // Isolate saved cars, settings and times in the lifetime of the test tab.
  await page.addInitScript(()=>{
   const read=Storage.prototype.getItem,write=Storage.prototype.setItem
   Storage.prototype.getItem=function(k){
    if(this===localStorage&&k.startsWith('lr.'))return read.call(sessionStorage,k)
    return read.call(this,k)
   }
   Storage.prototype.setItem=function(k,v){
    if(this===localStorage&&k.startsWith('lr.'))return write.call(sessionStorage,k,v)
    write.call(this,k,v)
   }
  })
  await page.goto((production?'http://127.0.0.1:4173/':server.resolvedUrls.local[0])+options)
  await page.bringToFront()
  await page.waitForFunction(()=>window.__game?.ready,null,{timeout:35000})
  console.log(await page.evaluate(()=>[window.__game.backend,window.__game.adapter,document.querySelector('#game').width,performance.getEntriesByType('resource').reduce((sum,x)=>sum+x.transferSize,0)]))
  async function shot(name,delay=500){
   await page.waitForTimeout(delay)
   await page.screenshot({path:dir+'/'+name+'.jpg',quality:96})
  }
  await action(page,shot,server,session)
  assert.deepEqual(errors,[])
 }catch(e){console.error(errors.slice(0,5),(await page.locator('body').innerText()).slice(0,400));throw e}
 finally{await page.close();await browser.close();await server?.close()}
}
if(process.argv[1]?.endsWith('paddock.mjs'))await inspect(process.argv[2]??'sprint',async(page,shot)=>{
 await shot('menu')
 await page.click('#play')
 await shot('chase',3000)
 await page.keyboard.down('c')
 await shot('side',700)
 await page.keyboard.up('c')
 await page.keyboard.press('m')
 await shot('map',1700)
},process.argv.includes('--production'))
