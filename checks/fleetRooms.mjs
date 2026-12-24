// Independent Chrome contexts with the full production car and multiplayer
// code in each window. No fake seats. Restrict every request to the game.
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
const [label='field-party',size='4',mixed='0']=process.argv.slice(2)
const count=Number(size)
assert(Number.isInteger(count)&&count>=3&&count<=8&&/^[\w-]+$/.test(label))
const dir='checks/out/'+label
await mkdir(dir,{recursive:true})
const server=await createServer({server:{port:5272,strictPort:true,host:'127.0.0.1',hmr:false},optimizeDeps:{noDiscovery:true,include:[]}})
await server.listen()
const url='http://127.0.0.1:5272/'
const connect=()=>chromium.connectOverCDP('http://127.0.0.1:9222',{timeout:9000})
const browser=await connect().catch(connect)
const contexts=[],pages=[],errors=[],log=[]
const shot=(p,id)=>p.screenshot({path:dir+'/'+id+'.jpg',quality:95})
const names=['Uma','Ed','Hollie','Noor','Rob','Sam','Kit','Al']
let code=''
async function open(i){
 const ctx=await browser.newContext({viewport:{width:count>4?800:960,height:count>4?450:540}})
 contexts.push(ctx)
 await ctx.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort())
 const p=await ctx.newPage()
 pages.push(p)
 p.on('pageerror',e=>errors.push([i,e.message]))
 p.on('crash',()=>errors.push([i,'tab crash']))
 p.on('response',r=>{if(r.status()>=400)errors.push([i,r.status(),r.url().split('?')[0]])})
 p.on('console',m=>{if(m.type()==='error'&&errors.length<10)errors.push([i,m.text().slice(0,130)])})
 const gl=Number(mixed)>0&&i>=Number(mixed)
 await p.goto(url+'?driver=1'+(gl?'&webgl=1':'')+(code?'&room='+code:''))
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:65000})
 await p.evaluate(async i=>{
  const g=window.__game
  g.applyQuality('low');g.prefs.sound=false
  const {garage}=await import('/src/game/garage.ts')
  await g.player.select(garage[i])
  const {pilot}=await import('/checks/drivers/pilot.ts')
  const {rounds,survey,coursePath}=await import('/src/game/rounds.ts')
  const roads=(await g.map.getRoads()).surface()
  g.arm=index=>{
   const auto=pilot(survey(coursePath(roads,rounds[index])),g.player.car,36+i,.39,1.37)
   g.driver.control=()=>{
    const input=auto.control()
    input.boost=Math.abs(input.steer)<.4&&input.throttle>0
    return input
   }
  }
 },i)
 if(!code)await p.click('#friends')
 await p.fill('#driverName',names[i])
 if(i){
  await p.click('#joinRoom')
  await p.waitForSelector('#roomCode',{timeout:8000})
 }else{
  await p.click('#makeRoom')
  await p.waitForSelector('#roomCode',{timeout:8000})
  code=await p.textContent('#roomCode')
 }
 console.log('Joined',i+1)
}
const all=fn=>Promise.all(pages.map(fn))
async function heat(index,sky){
 const host=pages[0]
 await host.click('#editEvent')
 await host.selectOption('#roomTrack',String(index))
 await host.selectOption('#roomSky',sky)
 await shot(host,'selector-'+index)
 await host.click('#saveEvent')
 await all(p=>p.waitForFunction(key=>document.querySelector('#meetingTime').innerText.includes(key),index?'Midnight':'Clear day'))
 await all(p=>p.evaluate(i=>window.__game.arm(i),index))
 for(const p of pages.slice(1))await p.click('#readyDriver')
 await host.waitForSelector('#readyDriver:enabled',{timeout:15000})
 await shot(host,'ready-'+index)
 await host.click('#readyDriver')
 await all(p=>p.waitForFunction(()=>window.__game.state.screen==='drive'&&window.__game.race.elapsed> -3.4,null,{timeout:100000}))
 const stats=await all(p=>p.evaluate(()=>{
  const g=window.__game,r=g.race
  return {backend:g.backend,cars:r.pack.length+1,track:r.current.id,weather:g.climate.key,start:r.online.room.start,gpu:g.stats().gpu}
 }))
 console.log('Grid',stats.map(s=>[s.cars,s.track,s.weather,Math.round(s.gpu/1e6)]))
 assert(stats.every(a=>a.cars===pages.length&&a.weather===sky&&a.start===stats[0].start))
 await shot(host,'grid-'+index)
 await all(p=>p.waitForFunction(()=>window.__game.race.progress.metres>46,null,{timeout:45000}))
 await shot(pages.at(-1),'launch-'+index)
 await all(p=>p.waitForFunction(()=>window.__game.state.screen==='raceResults'&&window.__game.race.online.room.phase==='results',null,{timeout:155000}))
 const ranks=await all(p=>p.locator('#allResults li').allTextContents())
 for(const a of ranks)assert.deepEqual(a,ranks[0])
 assert.equal(ranks[0].length,pages.length)
 assert(ranks[0].every(row=>row.includes(':')))
 console.log(ranks[0])
 await shot(host,'results-'+index)
 log.push({stats,standings:ranks[0]})
 await writeFile(dir+'/session.json',JSON.stringify(log))
}
try{
 for(let i=0;i<count;i++)await open(i)
 await heat(0,'clear')
 const original=pages.shift()
 await original.click('#exitResult')
 await original.waitForSelector('#title')
 const next=pages[0]
 await next.waitForSelector('#rematch:visible',{timeout:12000})
 await next.click('#rematch')
 await all(p=>p.waitForFunction(n=>document.querySelectorAll('#roster li').length===n&&window.__game.state.screen==='friends',count-1))
 assert.equal(await next.textContent('#roomCode'),code)
 await heat(1,'midnight')
 await all(p=>p.click('#exitResult'))
 assert.deepEqual(errors,[])
}catch(e){
 console.log(errors.slice(0,4))
 for(const [i,p] of pages.entries()){
  console.log(await p.evaluate(()=>{const g=window.__game;return [g?.backend,g?.state?.screen,g?.race?.elapsed,g?.race?.progress?.metres,document.querySelector('#load')?.innerText.slice(-180)]}).catch(e=>e.message.slice(0,100)))
  if(i<2||await p.evaluate(()=>window.__game?.state?.screen==='drive').catch(()=>false))await shot(p,'error-'+i).catch(()=>{})
 }
 throw e
}finally{
 for(const c of contexts)await c.close().catch(()=>{})
 await browser.close();await server.close()
}
