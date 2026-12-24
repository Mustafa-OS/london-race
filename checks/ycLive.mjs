// Fresh browser storage and the public URL only. No dev-server fallback.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir,readFile} from 'node:fs/promises'
const local=process.argv.includes('--local')
const host=local?await (await import('vite')).preview({configFile:false,build:{outDir:'checks/out/racing-release-web/dist/client'},preview:{host:'127.0.0.1',port:5251,strictPort:true}}):null
const base=local?'http://127.0.0.1:5251':'https://london-race-apex.captivatingcrumb128.chatgpt.site'
const dir='checks/out/yc-live-'+Date.now()
await mkdir(dir,{recursive:true})
const html=await readFile('checks/out/racing-release-web/dist/client/index.html','utf8')
const script=html.match(/\/assets\/index-[\w-]+\.js/)[0]
const browser=await chromium.connectOverCDP('http://127.0.0.1:9222')
const context=await browser.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1})
await context.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort())
const page=await context.newPage()
page.setDefaultTimeout(180000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message.slice(0,180)))
page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),new URL(r.url()).pathname])})
const start=Date.now()
async function capture(name){
 console.log(name,(Date.now()-start)/1000,await page.evaluate(()=>{
  const g=window.__game
  return [g?.backend,g?.race?.current?.id,g?.race?.pack?.length,g?.player?.car?.speed,g?.world?.loaded?.size]
 }),errors.slice(0,3))
 await page.screenshot({path:dir+'/'+name+'.jpg',quality:92})
}
try{
 const res=await page.goto(base+'/',{waitUntil:'domcontentloaded'})
 console.log(dir,res.status(),page.url(),script)
 assert.equal(res.status(),200)
 assert((await res.text()).includes(script),'Public homepage does not match this build')
 await page.bringToFront()
 await page.waitForFunction(()=>window.__game?.ready)
 assert.equal(await page.inputValue('#quality'),'ultra')
 await capture('menu')
 await page.click('#quickPlay')
 await page.waitForSelector('#skipFlight')
 assert.equal(await page.evaluate(()=>window.__game.race.current.id),'queen-victoria')
 assert.equal(await page.evaluate(()=>window.__game.race.pack.length),7)
 await capture('tour')
 if(await page.isVisible('#skipFlight'))await page.keyboard.press('Enter')
 await page.waitForFunction(()=>window.__game.race.elapsed>=0)
 await page.keyboard.down('w')
 await page.waitForFunction(()=>window.__game.player.car.speed>15,null,{timeout:30000})
 await capture('drive')
 await page.keyboard.up('w')
 await page.keyboard.press('Escape')
 assert.deepEqual(errors,[])
 console.log('Public Quick Play passed')
} catch(e){
 await capture('failed').catch(()=>{})
 throw e
}finally{await context.close();await browser.close();await host?.close()}
