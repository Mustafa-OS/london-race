import {visit} from './visit.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {summarise} from './speed.ts'

// A feedback loop at keyboard speed. Use only browser keys and clicks to
// move. Select the starting hub before the clock starts. Observe position
// to aim the next press. Do not set simulation time or inject drive inputs.
const [label='excursion',mode='hatch',course='3',seconds='440']=process.argv.slice(2)
const boat=mode==='boat',bike=mode==='bike'
const races=JSON.parse(await readFile('src/game/races.json','utf8'))
const dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])
const direction=(p,q)=>Math.atan2(p[0]-q[0],p[1]-q[1])
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const waypoints=[[2850,-744],[2600,-780],[2285,-888],[2055,-962],[1810,-965],[1554,-1030],
 [1300,-990],[1050,-986],[760,-915],[457,-825],[150,-653],[-8,-475],[-58,-283],[-73,-137]]
await visit(label,async({page,press,snap,dir})=>{
 const k=page.keyboard
 await page.evaluate(()=>{
  const backend=window.__game.r.backend
  const events=window.__pipelines=[]
  const create=backend.createRenderPipeline
  backend.createRenderPipeline=function(job,promises){
   const {object,material,geometry}=job
   const hierarchy=[]
   for(let o=object;o;o=o.parent)if(o.name)hierarchy.push(o.name)
   const item={time:performance.now(),hierarchy,material:material.name||material.type,
    samples:job.context?.sampleCount,attributes:Object.keys(geometry.attributes),
    n:geometry.attributes.position?.count,async:!!promises}
   events.push(item)
   return create.call(this,job,promises)
  }
 })
 if(boat||bike){
  await page.evaluate(async boat=>{
   const {player,transport,world}=window.__game
   const {p:[x,z]}=boat?transport.hubs.filter(h=>h.offers.includes('boat')).sort((a,b)=>
    Math.hypot(a.p[0]-2923,a.p[1]+804)-Math.hypot(b.p[0]-2923,b.p[1]+804))[0]:
    transport.hubs.find(h=>h.radius===22&&h.offers.includes('bike'))
   world.update({x,z},{x:0,z:0})
   await world.settled()
   player.car.position.set(x,world.heightAt(x,z),z)
   transport.update()
  },boat)
  await press('e')
  await page.locator('#offers button').filter({hasText:boat?'Speedboat':'Hire bike'}).click({timeout:5000})
  await page.waitForFunction(m=>window.__game.player.mode===m,mode)
 }
 if(!boat){
  await press('m')
  await page.locator('#races').click()
  await page.locator('#courseList button').nth(+course-1).click()
  await page.locator('#jump').click()
  await page.waitForFunction(()=>window.__game.race.elapsed<0)
 }
 const {start,end}=races[+course-1]
 const p0=await page.evaluate(()=>{const p=window.__game.player.car.position;return [p.x,p.z]})
 const path=boat?[p0,...waypoints]:[start,...await page.evaluate(async([start,end])=>{
  const graph=(await window.__game.map.getRoads()).surface()
  return graph.route(start,end)
 },[start,end]),end]
 const pts=[path[0]]
 for(let j=1;j<path.length;j++){
  const a=path[j-1],b=path[j],n=Math.ceil(dist(a,b))
  for(let i=1;i<=n;i++)pts.push([a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n])
 }
 const at=i=>pts[Math.min(pts.length-1,Math.max(0,i))]
 const limits=pts.map((p,i)=>{
  if(boat)return 18.8
  const curve=Math.abs(wrap(direction(at(i-4),p)-direction(p,at(i+4))))
  return Math.min(bike?11.1:21,Math.sqrt((bike?24:32)/Math.max(.01,curve)))
 })
 for(let i=limits.length-2;i>=0;i--)limits[i]=Math.min(limits[i],Math.sqrt(limits[i+1]**2+(bike?7:13)*dist(at(i),at(i+1))))
 const held=new Set()
 async function keys(active){
  for(const key of held)if(!active.includes(key)){await k.up(key);held.delete(key)}
  for(const key of active)if(!held.has(key)){await k.down(key);held.add(key)}
 }
 const state=()=>page.evaluate(()=>{
  const {player,state,race}=window.__game,c=player.car,p=c.position
  return [[p.x,p.z],c.speed,c.angle,c.steer,c.falls,player.mode,state.screen,race.elapsed,document.hidden]
 })
 if(!boat)await page.waitForFunction(()=>window.__game.race.elapsed>=0)
 await page.evaluate(()=>{
  const trace=window.__trip={frames:[],running:true,start:performance.now()}
  let prev=performance.now()
  function frame(){
   if(!trace.running)return
   const now=performance.now()
   trace.frames.push(now-prev)
   prev=now
   requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
 })
 const begin=performance.now(),log=[]
 let last=0,i=0,travel=0,nextShot=18,report=0,stuck=0,finished=false,back=0
 try{
  for(;;){
   const [p,speed,yaw,steer,falls,current,screen,race,hidden]=await state()
   const time=(performance.now()-begin)/1000
   assert.equal(hidden,false)
   assert.equal(current,mode)
   if(screen==='finish'||boat&&dist(p,at(pts.length))<23){finished=true;break}
   if(time>+seconds)break
   const prev=i
   for(let j=i+1;j<=Math.min(i+40,pts.length-1);j++)if(dist(p,at(j))<dist(p,at(i)))i=j
   if(prev!==i)last=time
   if(time-last>4){
    if(stuck++>=5)break
    back=time+1.21;last=time+1.22
   }
   const aim=at(i+Math.round((boat?23:bike?3.8:4.3)+Math.abs(speed)*(boat?.9:.47)))
   const turn=wrap(yaw-direction(p,aim)),delta=turn-steer*(boat?.13:bike?.256:.17)
   const target=limits[i]*Math.max(boat?0:.28,Math.cos(turn))
   let key=delta>.043?'d':delta<-.043?'a':''
   if(time<back)key='s'
   else if(speed<target-.17)key+='w'
   else if(speed>target+.46)key+='s'
   await keys(key)
   if(log.length)travel+=dist(p,log.at(-1)[1])
   log.push([time,p,speed,yaw,steer,falls,i,turn,key,race])
   if(time>=report){
    console.log([mode,Math.floor(time),p.map(Math.round),Math.round(speed),key,i,pts.length,stuck])
    report+=45
   }
   if(time>=nextShot&&Math.abs(delta)<.08){
    await snap(mode+'-'+Math.floor(time));nextShot+=73
   }
   await page.waitForTimeout(39)
  }
 }finally{await keys('')}
 const duration=(performance.now()-begin)/1000
 const {frames,start:epoch,pipelines}=await page.evaluate(()=>{
  window.__trip.running=false
  return {...window.__trip,pipelines:window.__pipelines}
 })
 const result={mode,finished,duration,travel,stuck,where:await state(),stats:summarise(frames)}
 await writeFile(dir+'/play.json',JSON.stringify({result,log,frames,epoch,pipelines}))
 console.log(result)
 await snap('end',300)
 assert.ok(finished,'Stopped before reaching the destination')
},{query:'profile=1'})
