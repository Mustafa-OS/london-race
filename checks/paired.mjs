// Exercise an independent compiled game server using only keys and buttons.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const [label='duet',port='5265']=process.argv.slice(2)
assert(/^[\w-]+$/.test(label)&&/^\d+$/.test(port))
const dir='checks/out/'+label
await mkdir(dir,{recursive:true})
const base='http://127.0.0.1:'+port
const connect=()=>chromium.connectOverCDP('http://127.0.0.1:9222',{timeout:8500})
const browser=await connect().catch(connect)
const contexts=[],pages=[],errors=[]
const shot=(p,n)=>p.screenshot({path:dir+'/'+n+'.jpg',quality:93})
async function open(name,code=''){
 const ctx=await browser.newContext({viewport:{width:1600,height:900}})
 contexts.push(ctx)
 await ctx.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort())
 const p=await ctx.newPage();pages.push(p)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 await p.goto(base+'/'+(code?'?room='+code:''),{waitUntil:'commit'})
 await p.waitForSelector('#load')
 if(!code)await shot(p,'loading')
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:50000})
 if(!code){await shot(p,'title');await p.click('#friends')}
 await p.fill('#driverName',name)
 return p
}
try{
 const a=await open('Blair')
 await a.selectOption('#friendSky','midnight')
 await a.click('#makeRoom')
 await a.waitForSelector('#roomCode',{timeout:4500})
 const b=await open('Kit',await a.textContent('#roomCode'))
 await b.click('#joinRoom')
 await b.click('#readyDriver')
 await a.waitForSelector('#readyDriver:enabled')
 await shot(a,'lobby')
 await a.click('#readyDriver')
 await a.waitForSelector('#skipFlight',{timeout:45000})
 await a.click('#skipFlight')
 await a.waitForSelector('#flyover',{state:'hidden',timeout:2000})
 await Promise.all(pages.map(p=>p.waitForFunction(()=>window.__game.state.screen==='drive'&&window.__game.race.elapsed> -2.7,null,{timeout:50000})))
 const starts=await Promise.all(pages.map(p=>p.evaluate(()=>window.__game.race.online.room.start)))
 assert.equal(starts[0],starts[1])
 await shot(b,'grid')
 await Promise.all(pages.map(p=>p.keyboard.down('w')))
 await a.waitForFunction(()=>window.__game.player.car.boost.charge>0,null,{timeout:10000})
 await a.keyboard.down('Shift')
 await a.waitForFunction(()=>window.__game.player.car.boost.active)
 await shot(a,'boost')
 await b.waitForFunction(()=>window.__game.race.pack[0]?.speed>25.8,null,{timeout:3500})
 const views=await Promise.all(pages.map(p=>p.evaluate(()=>[window.__game.race.place,window.__game.race.pack.length,window.__game.race.progress.metres,window.__game.race.pack[0].metres])))
 console.log('Player and opponent metres',views)
 assert(views.every(([,count,m,d])=>count===1&&m>30&&d>30))
 await a.keyboard.up('Shift')
 await Promise.all(pages.map(p=>p.keyboard.up('w')))
 await b.keyboard.press('Escape')
 await a.waitForFunction(()=>window.__game.race.online.room.drivers[1].pose?.paused&&window.__game.race.pack[0].speed===0,null,{timeout:4000})
 await shot(b,'pause')
 assert.equal(await b.inputValue('#weather'),'midnight')
 await b.click('#leaveRace')
 await b.waitForSelector('#title')
 assert.equal(await b.evaluate(()=>window.__game.climate.key),'sunset')
 await a.waitForFunction(()=>window.__game.race.pack[0]?.metres===-1,null,{timeout:6000})
 await a.keyboard.press('Escape')
 await a.click('#leaveRace')
 await a.waitForSelector('#title')
 await a.click('#options')
 await a.click('#resume')
 await a.waitForSelector('#title')
 assert.deepEqual(errors,[])
} catch(e){
 console.log(errors.slice(0,7))
 for(const [i,p] of pages.entries()){
  console.log(await p.evaluate(()=>[window.__game?.state?.screen,document.querySelector('#roomNotice')?.textContent,document.querySelector('#load')?.textContent?.slice(0,140)]))
  await shot(p,'failure-'+i)
 }
 throw e
}finally{
 for(const ctx of contexts)await ctx.close()
 await browser.close()
}
