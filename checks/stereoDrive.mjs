// Inspect this game's Web Audio output only. No device recording or volume changes.
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {inspect} from './paddock.mjs'

const label=process.argv[2]??'stereo'
await inspect(label,async page=>{
 await page.evaluate(()=>{
  const probe=window.__game.stereo={starts:[],frames:0,peak:[0,0],side:0,power:0}
  const names=new WeakMap()
  const response=Response.prototype.arrayBuffer
  Response.prototype.arrayBuffer=async function(){
   const bytes=await response.call(this)
   const id=this.url.match(/\/art\/fx-(\w+)\.wav$/)
   if(id)names.set(bytes,id[1])
   return bytes
  }
  const decode=BaseAudioContext.prototype.decodeAudioData
  BaseAudioContext.prototype.decodeAudioData=async function(data,...args){
   const result=await decode.call(this,data,...args)
   if(names.has(data))names.set(result,names.get(data))
   return result
  }
  const start=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(...args){
   const id=names.get(this.buffer)
   if(id)probe.starts.push({id,loop:this.loop,time:this.context.currentTime})
   return start.apply(this,args)
  }
  const connect=AudioNode.prototype.connect
  AudioNode.prototype.connect=function(...args){
   if(this instanceof GainNode&&args[0]===this.context.destination){
    const split=this.context.createChannelSplitter(2)
    connect.call(this,split)
    const analysers=[0,1].map(index=>{
     const a=this.context.createAnalyser()
     a.fftSize=1024
     split.connect(a,index)
     return a
    })
    const samples=analysers.map(a=>new Float32Array(a.fftSize))
    function scan(){
     for(let i=0;i<2;i++){
      analysers[i].getFloatTimeDomainData(samples[i])
      for(const x of samples[i])probe.peak[i]=Math.max(probe.peak[i],Math.abs(x))
     }
     const [l,r]=samples
     for(let i=0;i<l.length;i++){
      probe.side+=(l[i]-r[i])**2
      probe.power+=l[i]**2+r[i]**2
     }
     probe.frames++
     requestAnimationFrame(scan)
    }
    requestAnimationFrame(scan)
   }
   return connect.apply(this,args)
  }
 })
 await page.click('#competition')
 await page.click('#launch')
 await page.waitForFunction(()=>window.__game.state.screen==='drive'&&window.__game.race.elapsed>-.4)
 await page.keyboard.down('w')
 await page.waitForFunction(()=>window.__game.player.car.boost.charge>0,null,{timeout:15000})
 await page.keyboard.down('Shift')
 await page.waitForFunction(()=>window.__game.player.car.boost.active)
 await page.waitForTimeout(950)
 await page.keyboard.up('Shift')
 await page.keyboard.up('w')
 await page.keyboard.press('r')
 await page.waitForFunction(()=>window.__game.race.elapsed<0)
 await page.waitForFunction(()=>window.__game.race.elapsed>.25)
 // Align a rear impact just after the restart. The solver fires the cue.
 await page.evaluate(()=>{
  const {player,race}=window.__game,c=player.car
  const a=race.pack.reduce((a,b)=>a.metres<b.metres?a:b)
  c.position.x=a.x+4.35*Math.sin(a.angle)
  c.position.z=a.z+4.35*Math.cos(a.angle)
  c.angle=a.angle
  c.speed=23
 })
 await page.waitForFunction(()=>window.__game.player.car.impact.source==='rival',null,{timeout:2500})
 await page.waitForTimeout(1100)
 const result=await page.evaluate(()=>window.__game.stereo)
 await writeFile('checks/out/'+label+'/output.json',JSON.stringify(result,null,1))
 const events=result.starts.filter(s=>!s.loop).map(s=>s.id)
 const loops=new Set(result.starts.filter(s=>s.loop).map(s=>s.id))
 const width=Math.sqrt(result.side/result.power)
 console.log({events,loops,frames:result.frames,peaks:result.peak,width})
 for(const id of ['boost','impact'])assert(events.includes(id),id)
 for(const id of ['motor','idle','v8','v12','skid','spray'])assert(loops.has(id),id)
 assert(result.frames>100&&result.peak.every(v=>v>.01&&v<1))
 assert(width>.01)
})
