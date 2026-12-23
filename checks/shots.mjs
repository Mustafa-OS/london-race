import {chromium} from 'playwright'
import {createServer} from 'vite'
import {mkdir} from 'node:fs/promises'
import cameras from './cameras.json' with {type:'json'}
const [label,...views]=process.argv.slice(2)
if(!/^[a-z0-9-]+$/i.test(label))throw Error('capture name')
const server=await createServer({server:{host:'127.0.0.1',port:5196,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}})
await server.listen()
const folder='checks/out/'+label
await mkdir(folder,{recursive:true})
const connect=()=>chromium.connectOverCDP('http://127.0.0.1:9222',{timeout:6000})
const browser=await connect().catch(connect)
const page=await browser.contexts()[0].newPage()
try{
 const session=await page.context().newCDPSession(page)
 await session.send('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false})
 page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(0,240))})
 page.on('pageerror',e=>console.error(e.message))
 await page.goto(server.resolvedUrls.local[0]+'?shots=1')
 await page.waitForFunction(()=>window.__game?.ready||document.querySelector('#load button'))
 if(!await page.evaluate(()=>window.__game?.ready))throw Error(await page.locator('#load').innerText())
 for(const name of views.length?views:Object.keys(cameras)){
  if(!/^[a-z0-9-]+$/i.test(name))throw Error('view name')
  await page.evaluate(n=>window.__game.setCamera(n),name)
  await page.waitForTimeout(320)
  await page.screenshot({path:folder+'/'+name+'.png'})
  console.log(folder+'/'+name)
 }
}finally{await page.close();await browser.close();await server.close()}
