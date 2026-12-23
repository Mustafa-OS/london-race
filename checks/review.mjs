// Capture the same physical viewpoints in the existing Chrome, including difficult ones.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import details from './details.json' with {type:'json'}
import pilot from './corridor.json' with {type:'json'}
import spec from './views.json' with {type:'json'}
const [stage,...pick]=process.argv.slice(2)
assert.match(stage,/^[a-zA-Z0-9-]+$/)
const frozen=stage==='before'||stage==='after'
const root=(frozen?'checks/review/':'checks/out/')+stage
const corridor=stage.startsWith('pilot-')
const catalog=corridor?(stage.startsWith('pilot-detail-')?details:pilot).map(([name,x,z,a,b,fov])=>({name,category:'survey',camera:[x,1.64,z,a,2.07,b,fov]})):spec.views
const views=catalog.filter(v=>!pick.length||pick.includes(v.name))
assert.ok(views.length&&(!pick.length||views.length===pick.length))
await mkdir(root,{recursive:true})
if(stage==='before')for(const {name} of views)assert.ok(!existsSync(root+'/'+name+'.jpg'),'Baseline locked '+name)
const server=await createServer({server:{host:'127.0.0.1',port:5233,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}})
await server.listen()
const connect=()=>chromium.connectOverCDP('http://127.0.0.1:9222',{timeout:7000})
const errors=[],failed=[]
const browser=await connect().catch(connect)
const page=await browser.contexts()[0].newPage()
try{
 const session=await page.context().newCDPSession(page)
 await session.send('Emulation.setDeviceMetricsOverride',{width:spec.width,height:spec.height,deviceScaleFactor:1,mobile:false})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,280))})
 page.on('requestfailed',r=>failed.push(r.url()))
 await page.goto(server.resolvedUrls.local[0]+'?shots=1')
 await page.waitForFunction(()=>window.__game?.ready||document.querySelector('#load button'))
 await page.evaluate(async()=>{
  const g=window.__game
  if(!g?.ready)throw Error(document.querySelector('#load').innerText)
  g.state.started=true;g.applyQuality('normal')
  g.world.expand()
  await g.world.settled()
 })
 for(const v of views){
  await page.evaluate(async v=>{
   const g=window.__game,{player:p,world:w,rail,map}=g
   const c=p.car
   p.model.visible=!!v.vehicle
   if(v.category==='map'){
    await g.pose([53.18,11.37,-5.96,-214,26,49,43])
    c.position.set(45,w.heightAt(45,-7),-7);c.angle=Math.PI/2-.019
    await map.open();map.frame(v.centre,v.scale)
   }else if(v.carriage){
    const {carriage}=await import('/src/render/interior.ts')
    const cabin=carriage(v.carriage)
    await cabin.ready()
    await g.pose(v.camera,()=>cabin(g.r,11.375,v.carriage==='Jubilee'?'Next  ·  Waterloo':'Next  ·  Green Park',true,v.camera))
   }else{
    if(v.category==='survey'){
     const [x,,z]=v.camera
     w.update({x,z},{x:0,z:0})
     await w.settled()
     const y=w.heightAt(x,z)
     v.camera[1]+=y;v.camera[4]+=y
    }
    await g.pose(v.camera)
    const [x,z,angle]=v.park??[v.camera[0],v.camera[2],0]
    c.position.set(x,w.heightAt(x,z),z)
    c.speed=0;c.angle=angle
    if(v.vehicle){p.use(v.vehicle);p.update(0)}
    rail.update()
    g.transport.update()
   }
   if(g.reviewReady)await g.reviewReady(v)
   await w.settled()
   for(let i=0;i<10;i++)await new Promise(requestAnimationFrame)
  },v)
  await page.waitForTimeout(400)
  if(errors.length)throw Error(errors[0])
  const bytes=await page.screenshot({type:'jpeg',quality:96})
  await writeFile(root+'/'+v.name+'.jpg',bytes,{flag:stage==='before'?'wx':'w'})
  console.log(stage,v.name,bytes.length)
 }
 assert.deepEqual(errors,[]);assert.deepEqual(failed,[])
}finally{
 console.log(errors.slice(0,3),failed.slice(0,3))
 await page.close();await browser.close();await server.close()
}
