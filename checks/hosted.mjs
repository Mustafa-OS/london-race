// Exercise only the published game, in a fresh anonymous Chrome context.
// Run at a real display refresh. Report actual time to menu, grid and movement.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
const root='https://london-race-apex.captivatingcrumb128.chatgpt.site'
const label=process.argv[2]??'hosted'
assert.match(label,/^[\w-]+$/)
const dir='checks/out/'+label
await mkdir(dir,{recursive:true})
const local=process.argv.includes('--local')
const base=local?'http://127.0.0.1:5251':root
const host=local?await (await import('vite')).preview({build:{outDir:(await import('node:fs')).existsSync('checks/out/racing-release-web/dist/client/index.html')?'checks/out/racing-release-web/dist/client':'checks/out/racing-release-web/dist'},preview:{port:5251,host:'127.0.0.1',strictPort:true}}):null
// Use a local read-only route and the same steering calculations as the distance
// test. On the public build the only inputs to the car are actual key presses.
async function prepareDriver(){
 const {createServer}=await import('vite')
 const {readFile}=await import('node:fs/promises')
 const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,include:[]}})
 try{
  const {Roads}=await server.ssrLoadModule('/src/game/places.ts')
  const {rounds,coursePath,survey}=await server.ssrLoadModule('/src/game/rounds.ts')
  const {pilot}=await server.ssrLoadModule('/checks/drivers/pilot.ts')
  const roads=new Roads(JSON.parse(await readFile('public/map/roads.json','utf8')))
  const line=survey(coursePath(roads,rounds[0]))
  return car=>pilot(line,car,22,.44,1.22,.94)
 }finally{await server.close()}
}
const driver=process.argv.includes('--finish')?await prepareDriver():null
const browser=await chromium.connectOverCDP('http://127.0.0.1:9222',{timeout:15000})
const ctx=await browser.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1})
const page=await ctx.newPage()
await ctx.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort())
const faults=[],network=[],stages=[]
page.on('pageerror',e=>faults.push(e.stack.slice(0,320)))
page.on('console',m=>{if(m.type()==='error')faults.push(m.text().slice(0,220))})
page.on('response',r=>{
 if(r.request().resourceType()==='script'&&r.ok()&&!/javascript/i.test(r.headers()['content-type']??'')){
  faults.push('Unexpected script type '+r.headers()['content-type']+' on '+new URL(r.url()).pathname)
 }
 if(r.status()>=400)network.push([r.status(),new URL(r.url()).pathname])})
const begin=performance.now()
const stage=async name=>{
 const stats=await page.evaluate(()=>{
  const g=window.__game,res=performance.getEntriesByType('resource')
  return {backend:g?.backend,screen:g?.state?.screen,elapsed:g?.race?.elapsed,pack:g?.race?.pack?.length,metres:g?.race?.progress?.metres,
  speed:g?.player?.car?.speed,charge:g?.player?.car?.boost?.charge,tiles:g?.world?.loaded?.size,MB:Math.round(res.reduce((s,r)=>s+r.transferSize,0)/10000)/100,requests:res.length}
 })
 const report={name,seconds:+((performance.now()-begin)/1000).toFixed(1),...stats}
 stages.push(report);console.log(JSON.stringify(report))
 await page.screenshot({path:dir+'/'+name+'.jpg',quality:96})
}
const timeout=local?60000:180000
page.setDefaultTimeout(timeout)
try{
 await page.goto(base+'/',{waitUntil:'commit'})
 await page.bringToFront()
 await page.waitForSelector('#load')
 await stage('load')
 await page.waitForFunction(()=>window.__game?.ready||document.querySelector('#load button')||performance.getEntriesByType('resource').some(e=>e.name.includes('/assets/index-')&&e.name.endsWith('.js')&&e.contentType==='text/html'))
 assert.deepEqual(faults,[])
 await stage('title')
 assert(await page.evaluate(()=>window.__game?.ready))
 await page.click('#competition')
 await page.waitForSelector('#launch:enabled')
 await stage('calendar')
 const tracks=page.locator('#rounds button')
 assert.equal(await tracks.count(),12)
 await tracks.nth(9).click()
 await page.waitForSelector('#launch:enabled')
 await stage('circuit')
 await tracks.first().click()
 await page.click('#launch')
 await page.waitForFunction(()=>window.__game.state.screen==='drive'&&window.__game.race.current)
 await stage('grid')
 await page.waitForFunction(()=>window.__game.race.elapsed>=0)
 await page.keyboard.down('w')
 await page.waitForFunction(()=>window.__game.player.car.speed>15)
 await stage('start')
 if(process.argv.includes('--pulse')){
  await page.waitForFunction(()=>window.__game.player.car.boost.charge>0)
  await stage('pulse')
 }
 await page.waitForFunction(()=>window.__game.race.progress.metres>60)
 await stage('charge')
 await page.keyboard.up('w')
 if(!process.argv.includes('--first')){
  assert.equal(await page.locator('#order li').count(),8)
  const tower=await page.locator('#order li').evaluateAll(rows=>({
   position:Number(document.querySelector('#position').textContent),
   ranks:rows.map(r=>Number(r.firstChild.textContent)),
   driver:rows.findIndex(r=>r.classList.contains('local'))+1,
   names:rows.map(r=>r.querySelector('b').textContent),
   clear:rows.every((r,i)=>!i||r.getBoundingClientRect().top>=rows[i-1].getBoundingClientRect().bottom-.5)
  }))
  assert.deepEqual(tower.ranks,[1,2,3,4,5,6,7,8])
  assert.equal(tower.driver,tower.position)
  assert.equal(new Set(tower.names).size,8)
  assert(tower.clear)
  assert.equal(await page.evaluate(()=>window.__game.race.pack.length),7)
  assert(await page.evaluate(()=>window.__game.player.car.boost.charge>0))
  assert.equal(await page.locator('#boost strong').textContent(),'+2.5 s')
  await page.keyboard.down('s')
  await page.waitForFunction(()=>window.__game.player.car.speed<10)
  await page.keyboard.up('s')
  await page.keyboard.down('Shift')
  await page.keyboard.down('w')
  await page.waitForFunction(()=>window.__game.player.car.boost.intensity>.5)
  await stage('boost')
  await page.keyboard.up('Shift')
  await page.keyboard.up('w')
  assert(await page.evaluate(()=>window.__game.player.car.boost.charge<2.5))
 }
 await page.keyboard.press('Escape')
 await stage('pause')
 if(driver){
  const car={tune:await page.evaluate(()=>window.__game.player.car.tune)}
  const ai=driver(car),held=new Set()
  await page.click('#resume')
  const deadline=performance.now()+65000
  while(performance.now()<deadline){
   const f=await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>{
    const g=window.__game,c=g.player.car
    resolve({screen:g.state.screen,position:{x:c.position.x,z:c.position.z},speed:c.speed,angle:c.angle,steer:c.steer,charge:c.boost.charge})
   })))
   if(f.screen==='finish')break
   assert.equal(f.screen,'drive')
   Object.assign(car,f)
   const {throttle,brake,steer}=ai.control()
   const want=new Set()
   if(throttle)want.add('w')
   if(brake)want.add('s')
   if(Math.abs(steer)>.03&&Math.abs(steer)>.75*Math.abs(f.steer))want.add(steer>0?'d':'a')
   if(f.charge&&throttle&&Math.abs(steer)<.3&&f.speed<24)want.add('Shift')
   for(const k of held)if(!want.has(k)){await page.keyboard.up(k);held.delete(k)}
   for(const k of want)if(!held.has(k)){await page.keyboard.down(k);held.add(k)}
  }
  for(const k of held)await page.keyboard.up(k)
  await page.waitForSelector('#resultsGrid:visible',{timeout:2500})
  assert.equal(await page.locator('#standings>div').count(),8)
  assert.equal(await page.locator('#standings .you').count(),1)
  assert.equal(await page.locator('#sectors span').count(),3)
  assert.match(await page.innerText('#best'),/New personal best/)
  await stage('finish')
  await page.click('#resultsGrid')
  await page.waitForSelector('#launch:enabled')
  await stage('return')
 }
 assert.deepEqual(network,[])
 assert.deepEqual(faults,[])
}catch(e){
 await stage('last').catch(()=>{})
 console.log(faults.slice(0,4),network.slice(0,5))
 throw e
}finally{
 await writeFile(dir+'/log.json',JSON.stringify({network,faults,stages},null,2))
 await ctx.close();await browser.close();await host?.close()
}
