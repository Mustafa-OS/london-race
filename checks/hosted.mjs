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
const host=local?await (await import('vite')).preview({build:{outDir:'checks/out/racing-release-web/dist'},preview:{port:5251,host:'127.0.0.1',strictPort:true}}):null
const browser=await chromium.connectOverCDP('http://127.0.0.1:9222',{timeout:15000})
const ctx=await browser.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1})
const page=await ctx.newPage()
await ctx.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort())
const faults=[],network=[],stages=[]
page.on('pageerror',e=>faults.push(e.stack.slice(0,320)))
page.on('console',m=>{if(m.type()==='error')faults.push(m.text().slice(0,220))})
page.on('response',r=>{if(r.status()>=400)network.push([r.status(),new URL(r.url()).pathname])})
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
 await page.waitForFunction(()=>window.__game?.ready||document.querySelector('#load button'))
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
