import {chromium} from 'playwright'
import {createServer} from 'vite'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const server=await createServer({server:{host:'127.0.0.1',port:5214,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}})
await server.listen()
const dir='checks/out/races'
await mkdir(dir,{recursive:true})
const connect=()=>chromium.connectOverCDP('http://127.0.0.1:9222',{timeout:6000})
const browser=await connect().catch(connect)
const page=await browser.contexts()[0].newPage()
const errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.on('pageerror',e=>errors.push(e.stack))
const shot=async name=>{await page.waitForTimeout(310);await page.screenshot({path:dir+'/'+name+'.png'});console.log(name)}
try{
 const {driveCourse}=await server.ssrLoadModule('/checks/drivers/driver.ts')
 const {courses}=await server.ssrLoadModule('/src/game/race.ts')
 const inputs=[]
 driveCourse(courses[0],'hatch',inputs)
 const session=await page.context().newCDPSession(page)
 await session.send('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false})
 await page.goto(server.resolvedUrls.local[0]+'?driver=1')
 await page.waitForFunction(()=>window.__game?.ready)
 await page.locator('#play').click()
 await page.keyboard.press('m')
 await page.locator('#races').click()
 await shot('list')
 await page.locator('#courseList button').first().click()
 await page.locator('#jump').click()
 await page.locator('#count').waitFor()
 await shot('countdown')
 await page.keyboard.press('r')
 await page.waitForFunction(()=>window.__game.race.elapsed< -2)
 await page.evaluate(inputs=>window.__game.testInputs.push(...inputs),inputs)
 await page.waitForFunction(()=>window.__game.race.elapsed>4)
 await shot('race')
 await page.waitForFunction(()=>window.__game.race.elapsed>23)
 await shot('turn')
 await page.waitForFunction(()=>window.__game.state.screen==='finish',null,{timeout:18000})
 await shot('result')
 await page.locator('#again').click()
 await page.waitForFunction(()=>window.__game.race.elapsed<0&&window.__game.state.screen==='drive')
 await page.waitForFunction(()=>window.__game.race.elapsed>1.3)
 await shot('ghost')
 await page.keyboard.press('m')
 assert.ok(await page.locator('#jump').isHidden())
 await page.keyboard.press('m')
 const recovery=await page.evaluate(()=>{
  const {player:{car:c},race,world}=window.__game
  const go={throttle:1,steer:0,brake:0,handbrake:false}
  const old=c.falls
  c.position.set(-34,1.2,-81);c.step(go)
  const shore=c.falls>old&&!world.wet(c.position.x,c.position.z)
  const start=c.position.clone()
  c.position.x=4000;c.speed=25;c.step(go)
  const stopped=c.speed===0
  c.position.copy(start)
  return [shore,stopped,!!race.current]
 })
 assert.deepEqual(recovery,[true,true,true])
 await page.keyboard.press('Escape')
 await page.getByText('Leave race',{exact:true}).click()
 assert.equal(await page.evaluate(()=>window.__game.map.features.locked),false)
 assert.deepEqual(errors,[])
}catch(err){
 console.log(await page.evaluate(()=>{const g=window.__game;return [g.state.screen,g.race.elapsed,g.player.car.position,g.player.car.angle,g.testInputs.length]}))
 await shot('problem')
 throw err
}finally{console.log(errors.slice(0,3));await page.close();await browser.close();await server.close()}
