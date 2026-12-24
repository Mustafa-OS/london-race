import type {Car} from '../move/car'
import {transmission} from './powertrain'

const names=['idle','v8','v12','motor','spray','skid','impact','boost'] as const
type Effect=typeof names[number]
type Loop={level:GainNode,source:AudioBufferSourceNode}
const clamp=(x:number)=>Math.min(1,Math.max(0,x))

// A single bank is shared between all twelve cars. Only the first user
// gesture starts a context and requests the recordings.
export function raceAudio(ctx:AudioContext,output:GainNode){
 const loops=new Map<Effect,Loop>(),buffers=new Map<Effect,AudioBuffer>()
 const gears=transmission()
 let hit=0,burst=false,next=0
 for(const key of names){
  void fetch('/art/fx-'+key+'.wav').then(async res=>{
   if(!res.ok)throw Error(String(res.status))
   const buffer=await ctx.decodeAudioData(await res.arrayBuffer())
   buffers.set(key,buffer)
   if(key==='impact'||key==='boost')return
   const source=ctx.createBufferSource(),level=ctx.createGain()
   source.buffer=buffer;source.loop=true
   level.gain.value=0;source.connect(level).connect(output)
   loops.set(key,{level,source})
   source.start()
  }).catch(()=>console.warn('Audio sample unavailable',key))
 }
 function play(key:Effect,volume:number,pitch:number,pan=0){
  const buffer=buffers.get(key)
  if(!buffer)return
  const src=ctx.createBufferSource(),level=ctx.createGain(),stereo=ctx.createStereoPanner()
  src.buffer=buffer;src.playbackRate.value=pitch
  level.gain.value=volume;stereo.pan.value=Math.min(1,Math.max(-1,pan))
  src.connect(level).connect(stereo).connect(output)
  src.start()
 }
 function mix(key:Effect,gain:number,rate:number){
  const loop=loops.get(key)
  if(!loop)return
  loop.level.gain.setTargetAtTime(gain,ctx.currentTime,.043)
  loop.source.playbackRate.setTargetAtTime(rate,ctx.currentTime,.066)
 }
 return (car:Car,engine:string,wet:number,on:boolean,brake:boolean)=>{
  const electric=engine.toLowerCase().includes('electric')||engine.toLowerCase().includes('motor')
  const t=ctx.currentTime,v=Math.abs(car.speed),mode=electric?'electric':'sport'
  const {rpm,load,cut}=gears(t,car.speed,mode,car.throttle,car.slip)
  const rev=clamp((rpm-1020)/6130)
  const gain=(.29+.61*load+.16*rev)*(.61+.39*cut)*clamp(v/5+.2*load)
  const high=/12|10|six|6/i.test(engine)
  mix('idle',electric?0:.56*(1-clamp(v/10)),.88+.54*rev)
  mix('v8',electric?0:gain*(high?.26:.77),.64+rev*.98)
  mix('v12',electric?0:gain*(high?.69:.14),.57+rev*.65)
  mix('motor',electric?.21*gain:0,.35+v/54)
  mix('spray',wet*clamp(v/28)*.33,.69+.016*v)
  mix('skid',clamp((Math.abs(car.slip)-.056)*3.25+(brake?.19:0))*clamp((v-4)/9)*.8,.77+v*.009)
  const impact=car.impact
  if(hit!==impact.id){
   hit=impact.id
   if(on&&performance.now()-impact.time<280)
    play('impact',.31+1.35*impact.strength,1.24-.43*impact.strength,-impact.side*.7)
  }
  if(on&&car.boost.active&&!burst&&t>=next){
   play('boost',.81,1)
   next=t+.94
  }
  burst=car.boost.active
 }
}
