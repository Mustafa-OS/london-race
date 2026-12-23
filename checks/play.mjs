import {chromium} from 'playwright'
import {createServer} from 'vite'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const server=await createServer({server:{host:'127.0.0.1',port:5199,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}})
await server.listen()
const dir='checks/out/play'
await mkdir(dir,{recursive:true})
const connect=()=>chromium.connectOverCDP('http://127.0.0.1:9222',{timeout:6000})
const browser=await connect().catch(connect)
const page=await browser.contexts()[0].newPage()
const errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.on('pageerror',e=>errors.push(e.stack))
page.setDefaultTimeout(12000)
const shot=async name=>{await page.waitForTimeout(470);await page.screenshot({path:dir+'/'+name+'.png'});console.log(name)}
const jump=async ([x,z])=>page.evaluate(async([x,z])=>{
 const {player,world}=window.__game
 world.update({x,z},{x:0,z:0});await world.settled()
 player.car.position.set(x,world.heightAt(x,z),z)
 player.car.speed=0
},[x,z])
try{
 const session=await page.context().newCDPSession(page)
 await session.send('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false})
 await page.goto(server.resolvedUrls.local[0])
 await page.waitForFunction(()=>window.__game?.ready,null,{timeout:30000})
 await page.locator('#play').click()
 await page.evaluate(()=>window.__game.world.settled())
 await page.keyboard.press('m');await shot('map');await page.keyboard.press('m')
 const get=async mode=>page.evaluate(mode=>window.__game.transport.hubs.find(a=>a.offers.includes(mode)&&a.radius===(mode==='boat'?78:22)).p,mode)
 for(const [m,n] of [['sport','Sports car'],['electric','Electric SUV'],['taxi','London taxi'],['bike','Hire bike'],['boat','Speedboat']]){
  await jump(await get(m))
  await page.keyboard.press('e')
  if(m==='sport')await shot('switch')
  await page.locator('#offers button').filter({hasText:n}).click()
  assert.equal(await page.evaluate(()=>window.__game.player.mode),m)
  if(m!=='boat')await jump([38,-7])
  await page.keyboard.down('w');await shot(m);await page.keyboard.up('w')
 }
 await page.evaluate(()=>window.__game.player.use('bike'))
 await jump([-251,-30.41])
 await page.keyboard.press('e')
 await shot('station')
 await page.locator('#departures button').filter({hasText:'London Bridge'}).click()
 await page.waitForFunction(()=>document.querySelector('#nextStop').textContent.includes('Waterloo'),null,{timeout:43000})
 await shot('train')
 await page.keyboard.press('e')
 await page.waitForFunction(()=>window.__game.state.screen==='drive',null,{timeout:42000})
 assert.ok(await page.evaluate(()=>window.__game.player.car.position.x>400))
 await shot('waterloo')
 assert.deepEqual(errors,[])
}finally{console.log(errors.slice(0,3));await page.close();await browser.close();await server.close()}
