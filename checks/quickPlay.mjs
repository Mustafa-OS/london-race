import {inspect} from './paddock.mjs'
import assert from 'node:assert/strict'

await inspect(process.argv[2]??'quick-play',async(page,shot)=>{
 const route='Tower Bridge → Embankment'
 assert.equal(await page.inputValue('#quality'),'ultra')
 assert.equal(await page.evaluate(()=>window.__game.prefs.quality),'ultra')
 assert.equal(await page.textContent('#quickRoute'),route)
 assert.equal(await page.locator('#friendTrack option:checked').textContent(),'The Embankment')
 await shot('title')
 await page.keyboard.press('t')
 await page.waitForSelector('#launch:enabled')
 assert.equal(await page.textContent('#trackRoute'),route)
 assert.equal(await page.textContent('#trackName'),'The Embankment')
 await shot('events')
 await page.locator('#rounds button').first().click()
 await page.waitForSelector('#launch:enabled')
 await page.click('#leaveGrid')
 assert.equal(await page.textContent('#quickRoute'),'Big Ben → Strand')
 await page.click('#quickPlay')
 await page.waitForFunction(()=>window.__game.state.screen==='drive')
 assert.equal(await page.evaluate(()=>window.__game.race.current.name),'Clockwork')
 await page.keyboard.press('Escape')
 await page.selectOption('#quality','normal')
 await page.reload()
 await page.waitForFunction(()=>window.__game?.ready,null,{timeout:45000})
 assert.equal(await page.inputValue('#quality'),'normal')
 await page.click('#options')
 await page.selectOption('#quality','ultra')
 await page.click('#resume')
 await page.evaluate(()=>{
  const connect=AudioNode.prototype.connect
  AudioNode.prototype.connect=function(...args){
   if(args[0]===this.context.destination){
    const analyser=this.context.createAnalyser()
    connect.call(this,analyser)
    window.__game.audioCheck={ctx:this.context,analyser}
   }
   return connect.apply(this,args)
  }
 })
 await page.keyboard.press('Enter')
 console.log('Enter',await page.evaluate(()=>[window.__game.state.screen,document.activeElement?.id,window.__game.state.tip]))
 await page.waitForFunction(()=>window.__game.state.screen==='drive')
 assert.equal(await page.evaluate(()=>window.__game.race.current.name),'The Embankment')
 assert.equal(await page.evaluate(()=>window.__game.race.pack.length),7)
 await shot('grid',1000)
 await page.keyboard.down('w')
 await page.waitForFunction(()=>window.__game.player.car.boost.charge>0)
 await page.keyboard.down('Shift')
 await page.waitForFunction(()=>window.__game.player.car.boost.active)
 await shot('launch',350)
 await page.keyboard.up('Shift')
 await page.keyboard.up('w')
 await page.evaluate(()=>window.__game.audioCheck.ctx.suspend())
 await page.keyboard.press('w')
 await page.waitForFunction(()=>{
  const {ctx,analyser}=window.__game.audioCheck
  const samples=new Float32Array(1024)
  analyser.getFloatTimeDomainData(samples)
  return ctx.state==='running'&&samples.some(v=>Math.abs(v)>.005)
 })
 await page.keyboard.press('u')
 assert.equal(await page.evaluate(()=>window.__game.prefs.sound),false)
 await page.keyboard.press('u')
 assert.equal(await page.evaluate(()=>window.__game.prefs.sound),true)
 console.log('Ultra, saved quality, selection, Quick Play, Enter, grid and boost passed')
})
