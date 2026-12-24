// Use two independent browser contexts. Optionally exercise the six
// remaining room seats with clients using the exact same game protocol.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {readFileSync} from 'node:fs'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const [label='friends',extra='0',mode='leave',track='1']=process.argv.slice(2)
assert(/^[\w-]+$/.test(label))
const index=Number(track)-1
assert(Number.isInteger(index)&&index>=0&&index<12&&(!index||extra==='0'))
const dir='checks/out/'+label
await mkdir(dir,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',strictPort:true,port:5281,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}})
await server.listen()
const url='http://127.0.0.1:5281/'
const connect=()=>chromium.connectOverCDP('http://127.0.0.1:9222',{timeout:9000})
const browser=await connect().catch(connect)
const contexts=[],pages=[],errors=[],peers=[]
let timer
const call=async payload=>{
 const res=await fetch(url+'api/london-race/room',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)})
 const data=await res.json()
 if(data.error)throw Error(data.error)
 return data
}
async function player(name,code=''){
 const context=await browser.newContext({viewport:{width:1280,height:720}})
 contexts.push(context)
 const p=await context.newPage()
 pages.push(p)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,190))})
 await context.route('**/*',route=>new URL(route.request().url()).origin===url.slice(0,-1)?route.continue():route.abort())
 await p.goto(url+'?driver=1'+(code?'&room='+code:''))
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:50000})
 if(!code)await p.click('#friends')
 await p.fill('#driverName',name)
 await p.evaluate(async index=>{
  const g=window.__game
  g.prefs.sound=false
  g.applyQuality('low')
  const {pilot}=await import('/checks/drivers/pilot.ts')
  const {rounds,survey,coursePath,racePath}=await import('/src/game/rounds.ts')
  const course=rounds[index]
  const line=survey(racePath(coursePath((await g.map.getRoads()).surface(),course),course.laps))
  const auto=pilot(line,g.player.car,40)
  g.driver.control=()=>{
   const input=auto.control()
   input.boost=Math.abs(input.steer)<.44
   return input
  }
 },index)
 return p
}
async function runGrid(start,y){
 const load=name=>server.ssrLoadModule('/src/game/'+name+'.ts')
 const {Roads}=await load('places')
 const {rounds,coursePath,survey}=await load('rounds')
 const {direction}=await load('race')
 const {marshal}=await load('progress')
 const s=survey(coursePath(new Roads(JSON.parse(readFileSync('public/map/roads.json','utf8'))).surface(),rounds[0]))
 const gates=marshal(s,1).gates
 await Promise.all(peers.map(async(peer,k)=>{
  let i=0
  while(Date.now()<start+85000){
   const t=Math.max(0,(Date.now()-start)/1000)
   const speed=22-k*.85
   const m=7+4*k+speed*Math.max(0,t-1+Math.exp(-t))
   while(i<s.last&&s.metres[i+1]<=m)i++
   const [x,z]=s.at(i),angle=direction(s.at(i-1),s.at(i+1)),shift=k%2?1.3:-1.3
   const pose={x:x+shift*Math.cos(angle),y,z:z-shift*Math.sin(angle),index:i,angle,metres:s.metres[i],
    speed:speed*(1-Math.exp(-t)),steer:0,passed:gates.filter(a=>a<=i).length,finished:i===s.last}
   const snap=await call({...peer,heat:1,action:'frame',pose})
   if(snap.room.drivers.find(a=>a.id===snap.id)?.time)return
   await new Promise(resolve=>setTimeout(resolve,50))
  }
  throw Error('Grid driver timed out')
 }))
}
const shot=(p,name)=>p.screenshot({path:dir+'/'+name+'.jpg',quality:94})
const both=task=>Promise.all(pages.map(task))
try{
 const host=await player('Robin')
 await host.selectOption('#friendTrack',String(index))
 const weather=index?'shifting':'sunshower'
 await host.selectOption('#friendSky',weather)
 await shot(host,'setup')
 await host.click('#makeRoom')
 await host.waitForSelector('#roomCode',{timeout:6000})
 const code=await host.textContent('#roomCode')
 assert.equal(code.length,7)
 timer=setInterval(()=>{for(const peer of peers)void call({...peer,heat:1,action:'loaded'}).catch(e=>errors.push(e.message))},700)
 const guest=await player('Bea',code)
 await guest.click('#friendCar')
 await guest.click('#next')
 await guest.waitForFunction(()=>document.querySelector('#carName').textContent==='Volante 12')
 await guest.click('#confirm')
 await guest.click('#joinRoom')
 await guest.click('#readyDriver')
 for(let i=0;i<Number(extra);i++){
  const {token}=await call({action:'join',code,name:'Grid '+i,car:2+i})
  const peer={code,token}
  peers.push(peer);await call({...peer,action:'ready',ready:true})
 }
 await host.waitForFunction(n=>document.querySelectorAll('#roster li').length===n&&!document.querySelector('#readyDriver').disabled,2+peers.length,{timeout:7000})
 await shot(host,'lobby')
 await host.click('#readyDriver')
 await both(p=>p.waitForFunction(()=>window.__game.state.screen==='drive'&&window.__game.race.elapsed> -3.3,null,{timeout:70000}))
 const data=await both(p=>p.evaluate(()=>{
  const g=window.__game
  return {size:g.race.pack.length+1,start:g.race.online.room.start,visible:document.visibilityState,weather:g.climate.key,
   names:g.race.pack.map(a=>a.name),model:g.player.design.name,position:g.player.car.position.toArray()}
 }))
 console.log(data)
 assert.equal(data[0].start,data[1].start)
 assert(data.every(d=>d.size===2+peers.length&&d.weather===weather))
 assert(data[0].names.includes('Bea')&&data[1].names.includes('Robin'))
 const moving=mode==='moving'
 if(moving)clearInterval(timer)
 const run=moving?runGrid(data[0].start,data[0].position[1]).catch(e=>errors.push(e.message)):Promise.resolve()
 await both((p,i)=>shot(p,'grid-'+i))
 await both(p=>p.waitForFunction(()=>window.__game.race.pack.some(d=>d.speed>4),null,{timeout:15000}))
 await both((p,i)=>shot(p,'passing-'+i))
 if(index){
  await guest.keyboard.press('Escape')
  await host.waitForFunction(()=>window.__game.race.online.room.drivers[1].pose?.paused&&window.__game.race.pack[0].speed===0,null,{timeout:4000})
  await shot(guest,'paused');await shot(host,'ahead')
  await guest.click('#resume')
  await host.waitForFunction(()=>window.__game.race.pack[0].speed>5,null,{timeout:5000})
  if(index===9||index===10){
   await both(p=>p.waitForFunction(()=>window.__game.race.progress.lap===2,null,{timeout:290000}))
   await both((p,i)=>shot(p,'lap-two-'+i))
  }
 }
 if(moving){
  await both(p=>p.waitForFunction(()=>window.__game.race.pack.every(d=>d.speed>5),null,{timeout:8000}))
  await both((p,i)=>shot(p,'pack-'+i))
 }else if(peers.length){
  clearInterval(timer)
  for(const peer of peers)await call({...peer,action:'leave'})
 }
 await both(p=>p.waitForFunction(()=>window.__game.state.screen==='raceResults'&&document.querySelector('#allResults .self span:last-child')?.textContent.includes(':'),null,{timeout:index?480000:100000}))
 await run
 await host.waitForSelector('#rematch:visible',{timeout:6500})
 await guest.waitForTimeout(800)
 await both((p,i)=>shot(p,'finish-'+i))
 const results=await both(p=>p.locator('#allResults li').allTextContents())
 console.log(results[0])
 assert.deepEqual(results[0],results[1])
 if(moving){
  assert.equal(results[0].length,peers.length+2)
  assert(results[0].every(r=>r.includes(':')))
 }
 await host.click('#rematch')
 await both(p=>p.waitForSelector('#roster li',{timeout:4500}))
 assert.equal(await host.locator('#roster li:first-child span:nth-child(2)').textContent(),'Bea')
 await guest.click('#lobbyCar')
 await guest.click('#previous')
 await guest.waitForFunction(()=>document.querySelector('#carName').textContent==='Kestrel S')
 await guest.click('#confirm')
 await host.waitForFunction(()=>window.__game.state.screen==='friends'&&document.querySelector('#roster li:first-child span:nth-child(3)').textContent==='Kestrel S',null,{timeout:4500})
 await shot(host,'swapped')
 await guest.click('#exitFriends')
 assert.equal(await guest.evaluate(()=>window.__game.climate.key),'sunset')
 await host.click('#exitFriends')
 assert.deepEqual(errors,[])
} catch(e){
 console.log(errors.slice(0,5))
 for(const [i,p] of pages.entries()){
  await shot(p,'failure-'+i).catch(()=>{})
  console.log(await p.evaluate(()=>[window.__game?.state?.screen,window.__game?.race?.elapsed,window.__game?.race?.progress?.metres,document.querySelector('#roomNotice')?.textContent]).catch(()=>{}))
 }
 throw e
}finally{
 clearInterval(timer)
 for(const c of contexts)await c.close()
 await browser.close();await server.close()
}
