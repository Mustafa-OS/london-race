import assert from 'node:assert/strict'
import {inspect} from './paddock.mjs'
await inspect(process.argv[2]??'mix',async(page,shot)=>{
 await page.evaluate(()=>{
  // Tap only this game's output bus. Never touch system sound settings.
  const original=AudioNode.prototype.connect
  const info=window.__game.soundTest={runs:0,peak:0,pans:0}
  AudioNode.prototype.connect=function(...args){
   if(args[0]===this.context.destination&&this instanceof GainNode&&!info.analyser){
    const analyser=this.context.createAnalyser()
    analyser.fftSize=2048
    original.call(this,analyser)
    info.analyser=analyser
    const buffer=new Float32Array(2048)
    const read=()=>{
     analyser.getFloatTimeDomainData(buffer)
     for(const v of buffer)info.peak=Math.max(info.peak,Math.abs(v))
     info.runs++
     requestAnimationFrame(read)
    }
    read()
   }
   if(this instanceof StereoPannerNode)info.pans++
   return original.apply(this,args)
  }
 })
 await page.click('#competition')
 await page.click('#launch')
 await page.waitForFunction(()=>window.__game.state.screen==='drive'&&window.__game.race.elapsed>-.5)
 await page.keyboard.down('w')
 await page.waitForFunction(()=>window.__game.player.car.boost.charge>0,null,{timeout:15000})
 await page.keyboard.down('s')
 await page.keyboard.down('Shift')
 await page.waitForFunction(()=>document.querySelector('#boost span').textContent==='Release brake')
 await shot('blocked',100)
 await page.keyboard.up('s')
 await page.waitForFunction(()=>window.__game.player.car.boost.active)
 await shot('burst',250)
 const live=await page.evaluate(()=>{
  const g=window.__game,{peak,runs,pans}=g.soundTest
  const wav=performance.getEntriesByType('resource').filter(r=>r.name.includes('art/fx-')&&r.name.endsWith('.wav')&&r.decodedBodySize>0).length
  return {peak,runs,pans,wav,seconds:g.player.car.boost.charge,hint:document.querySelector('#boost span').textContent}
 })
 await page.keyboard.up('Shift')
 await page.keyboard.up('w')
 await page.keyboard.press('Escape')
 await page.waitForTimeout(1100)
 await page.evaluate(()=>window.__game.soundTest.peak=0)
 await page.waitForTimeout(240)
 const silent=await page.evaluate(()=>window.__game.soundTest.peak)
 console.log(live,{silent})
 assert(live.peak>.01&&live.peak<1&&live.pans>=7&&live.wav===8&&live.seconds<2.5)
 assert(live.hint.endsWith(' s'))
 assert(silent<.001)
})
