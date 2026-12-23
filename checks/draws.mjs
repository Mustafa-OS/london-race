// Measure actual Three submissions per scene owner, pass and camera.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import spec from './views.json' with {type:'json'}
const [label='draws',...names]=process.argv.slice(2)
assert.match(label,/^[a-zA-Z0-9-]+$/)
const dir='checks/out/'+label
await mkdir(dir,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:5254,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}})
await server.listen()
const connect=()=>chromium.connectOverCDP('http://127.0.0.1:9222',{timeout:7000})
const browser=await connect().catch(connect)
const page=await browser.contexts()[0].newPage()
const errors=[],records=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
page.on('pageerror',e=>errors.push(e.message))
try{
 const session=await page.context().newCDPSession(page)
 await session.send('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false})
 await page.goto(server.resolvedUrls.local[0]+'?shots=1')
 await page.waitForFunction(()=>window.__game?.ready)
 const views=spec.views.filter(v=>v.camera&&!v.carriage)
 views.push({name:'jermyn',camera:[-945,18.71,-912.9,-989,19.14,-888,63]})
 views.push({name:'approach',camera:[-2055,17,-100,-1995,17,-33,62]})
 for(const {name,camera} of views){
  if(names.length&&!names.includes(name))continue
  const profile=await page.evaluate(async c=>{
   const g=window.__game,{camera,scene,r,player,world:w}=g
   g.state.started=true
   g.applyQuality('normal')
   w.expand()
   await g.pose(c)
   player.car.position.fromArray(c)
   g.frontages(player.car.position);g.bays.update(player.car.position)
   if(g.reviewReady)await g.reviewReady()
   for(let i=0;i<45;i++)await new Promise(requestAnimationFrame)
   const log={},passes={}
   const draw=r.renderObject
   r.renderObject=function(...args){
    const [o,s,cam,geo,material,group]=args
    let obj=o
    while(obj.parent&&obj.parent!==s)obj=obj.parent
    const pass=cam===camera?'main':s===scene?'mirror':'misc'
    const key=(obj===w.group?'tiles':obj.name||obj.type)+'#'+obj.id+':'+(obj.children[0]?.name||'')
    const calls=log[key]??={main:0,mirror:0,misc:0,triangles:0}
    calls[pass]++
    calls.triangles+=(group?.count??geo.index?.count??geo.attributes.position?.count??0)*(o.isInstancedMesh?o.count:geo.instanceCount??1)/3
    passes[pass]=(passes[pass]||0)+1
    return draw.apply(this,args)
   }
   await new Promise(requestAnimationFrame)
   r.renderObject=draw
   const top=Object.entries(log).sort((a,b)=>b[1].main-a[1].main)
   return {passes,calls:r.info.render.drawCalls,memory:r.info.memory.total,triangles:r.info.render.triangles,top}
  },camera)
  records.push({name,...profile})
  console.log(name,profile.passes,profile.memory,Math.round(profile.triangles),profile.top.slice(0,9).map(([owner,count])=>owner+' '+count.main+'/'+count.mirror+'/'+Math.round(count.triangles/1e3)+'k').join(' | '))
 }
 await writeFile(dir+'/draws.json',JSON.stringify(records,null,2))
 assert.deepEqual(errors,[])
}finally{console.log(errors.slice(0,2));await page.close();await browser.close();await server.close()}
