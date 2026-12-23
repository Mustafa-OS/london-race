import {chromium} from 'playwright'
import {createServer} from 'vite'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const server=await createServer({server:{host:'127.0.0.1',port:5227,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}})
await server.listen()
const dir='checks/out/arrivals'
await mkdir(dir,{recursive:true})
const connect=()=>chromium.connectOverCDP('http://127.0.0.1:9222',{timeout:6000})
const browser=await connect().catch(connect)
const page=await browser.contexts()[0].newPage()
const errors=[],subset=process.argv.slice(2).map(Number)
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.on('pageerror',e=>errors.push(e.stack))
page.on('requestfailed',r=>errors.push(r.url()))
const shot=async name=>{
 await page.evaluate(()=>window.__game.world.settled())
 await page.waitForTimeout(460)
 await page.screenshot({path:dir+'/'+name+'.png'})
}
try{
 const session=await page.context().newCDPSession(page)
 await session.send('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false})
 await page.goto(server.resolvedUrls.local[0])
 await page.waitForFunction(()=>window.__game?.ready)
 await page.locator('#play').click()
 const places=await page.evaluate(()=>Object.entries(window.__game.world.places.landmarks))
 for(const [i,[name,p]] of places.entries()){
  if(subset.length&&!subset.includes(i))continue
  await page.evaluate(async p=>{
   const {player,state,world}=window.__game
   state.screen='loading'
   try{
    const {arrive}=await import('/src/game/travel.ts')
    await arrive(player.car,p)
    player.use('hatch')
   }finally{state.screen='drive'}
  },p)
  await shot('arrival-'+i)
  console.log(i,name)
 }
 if(!subset.length)for(let i=0;i<5;i++){
  await page.keyboard.press('m')
  await page.locator('#races').click()
  await page.locator('#courseList button').nth(i).click()
  await page.locator('#jump').click()
  await page.waitForFunction(()=>window.__game.state.screen==='drive'&&window.__game.race.elapsed<0)
  await shot('start-'+i)
  await page.keyboard.press('Escape')
  await page.getByText('Leave race',{exact:true}).click()
 }
 assert.deepEqual(errors,[])
}finally{console.log(errors.slice(0,4));await page.close();await browser.close();await server.close()}
