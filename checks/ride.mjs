import {visit} from './visit.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const label=process.argv[2]||'ride'
const old=process.argv.includes('--old'),manual=process.argv.includes('--manual')
const profile=process.argv.includes('--profile')
await visit(label,async({page,press,snap,dir,cdp})=>{
 assert.deepEqual(await page.evaluate(()=>{
  const seen=new Set(),duplicates=[]
  for(const {id} of document.querySelectorAll('[id]')){
   if(seen.has(id))duplicates.push(id)
   seen.add(id)
  }
  return duplicates
 }),[])
 const station=old?'Piccadilly Circus':'Westminster',destination=old?'Hyde Park Corner':'London Bridge'
 const first=old?'Green Park':'Waterloo'
 const shot=async(name,wait=0)=>{if(!profile)await snap(name,wait)}
 await page.evaluate(async name=>{
  const g=window.__game,w=g.world,p=g.player
  p.use('bike')
  const e=g.rail.entrances.find(e=>e.name===name)
  const [x,z]=e.at(0,name==='Westminster'?0:1.6)
  w.update({x,z},{x:0,z:0});await w.settled()
  p.car.position.set(x,w.heightAt(x,z),z);p.car.clearMotion()
  g.transport.update();g.rail.update()
 },station)
 await press('e')
 await page.waitForSelector('#departures button',{timeout:3300})
 await shot('station',240)
 await page.locator('#departures button').filter({hasText:destination}).click()
 const wait=async(f,arg=null,timeout=15000)=>page.waitForFunction(f,arg,{timeout})
 await wait(()=>window.__game.rail.journey?.time>.05)
 await page.evaluate(()=>{
  const g=window.__game,frames=[],events=[]
  let t=performance.now(),prev=''
  window.railFrames={frames,events}
  function tick(){
   const j=g.rail.journey
   if(!j)return
   const now=performance.now()
   const key=j.station+'/'+j.phase
   if(key!==prev){events.push([key,+j.time.toFixed(2)]);prev=key}
   frames.push([j.time,now-t,j.x,j.z,g.r?.info.render.triangles])
   t=now
   requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
 })
 await shot('hall')
 if(manual){
  await page.keyboard.down('w')
  await wait(()=>window.__game.rail.journey?.x<31)
  await page.keyboard.up('w')
  assert.equal(await page.evaluate(()=>window.__game.rail.journey.guided),false)
  await press('Escape')
  await shot('pause',360)
  await press('Escape');await press('g')
 }
 const atX=async x=>wait(x=>window.__game.rail.journey?.x<x,x)
 await atX(30.3);await shot('gate')
 await atX(24.6);await shot('descent')
 await atX(14.1);await shot('landing')
 await atX(5.12);await shot('platform')
 await wait(()=>window.__game.rail.journey?.left<4.93)
 await shot('approach')
 await wait(()=>window.__game.rail.journey?.door>.39)
 await shot('opening')
 await wait(()=>window.__game.rail.journey?.aboard)
 await shot('boarded',900)
 await press('f')
 await wait(()=>window.__game.rail.journey?.seat===1)
 await shot('seated',300)
 await page.waitForSelector('#railGuide',{state:'hidden',timeout:1200})
 await wait(s=>document.querySelector('#nextStop').textContent.includes(s),first,25000)
 await shot('leaving',530)
 await press('e')
 await wait(()=>window.__game.rail.journey?.fraction>.38)
 await shot('tunnel')
 await wait(s=>window.__game.rail.journey?.station===s,first,30000)
 await shot('arrival',850)
 await wait(()=>window.__game.rail.journey?.x>2.35)
 await shot('exit')
 await wait(()=>window.__game.rail.journey?.x>10)
 await shot('up')
 await wait(()=>window.__game.rail.journey?.x>26)
 await shot('gates-back')
 if(profile){
  await cdp.send('Profiler.enable')
  await cdp.send('Profiler.setSamplingInterval',{interval:333})
  await page.evaluate(()=>{
   const backend=window.__game.r.backend,original=backend.createRenderPipeline
   window.__programs=[]
   backend.createRenderPipeline=function(job,promises){
    window.__programs.push([performance.now(),job.material.name||job.material.type,job.context?.sampleCount])
    return original.call(this,job,promises)
   }
  })
  await cdp.send('Profiler.start')
 }
 await wait(()=>window.__game.state.screen==='drive')
 if(profile){
  const {profile:cpu}=await cdp.send('Profiler.stop')
  await cdp.send('Profiler.disable')
  const programs=await page.evaluate(()=>window.__programs)
  await writeFile(dir+'/exit.json',JSON.stringify({cpu,programs}))
 }
 const s=await page.evaluate(n=>{
  const g=window.__game,c=g.player.car,p=c.position,entry=g.rail.entrances.find(e=>e.name===n)
  const {frames,events}=window.railFrames
  const gaps=frames.map(f=>f[1]).sort((a,b)=>a-b),count=gaps.length
  return {events,position:p.toArray(),walking:g.player.walking,
    error:Math.hypot(p.x-entry.pt[0],p.z-entry.pt[1]),fps:1000*count/gaps.reduce((a,b)=>a+b,0),
    low:1000/gaps[Math.floor(.99*count)],worst:frames.sort((a,b)=>b[1]-a[1]).slice(0,9),count}
 },first)
 console.log(JSON.stringify(s));await writeFile(dir+'/journey.json',JSON.stringify(s,null,2))
 assert.ok(s.walking&&s.error<3.55)
 await shot('street',600)
},{query:profile?'profile=1':''})
