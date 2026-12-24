import type {Pack} from '../game/pack'
import {garage} from '../game/garage'
import type {Car} from '../move/car'
import {transmission} from './powertrain'

const names=['idle','v8','v12','motor','spray','skid','impact','boost'] as const
type Effect=typeof names[number]
type Loop={level:GainNode,source:AudioBufferSourceNode}
const clamp=(x:number)=>Math.min(1,Math.max(0,x))

// Positive pan to the driver's right. A closing car rises in pitch.
// Use relative velocity, so cruising together does not shift the engine.
export function passing(car:Pick<Car,'angle'|'position'|'velocity'>,r:Pick<Pack[number],'x'|'z'|'angle'|'speed'>){
 const dx=r.x-car.position.x,dz=r.z-car.position.z
 const dist=Math.max(1,Math.hypot(dx,dz))
 const pan=(dx*Math.cos(car.angle)-dz*Math.sin(car.angle))/dist
 const closing=((car.velocity.x+Math.sin(r.angle)*r.speed)*dx+
  (car.velocity.z+Math.cos(r.angle)*r.speed)*dz)/dist
 const doppler=343/(343-Math.max(-60,Math.min(60,closing)))
 const level=clamp(1-dist/43)**2*(.09+.19*clamp(Math.abs(r.speed)/20))
 return {pan:pan*.92,doppler,level}
}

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
 const voices=new Map<number,Loop&{key:Effect,pan:StereoPannerNode}>()
 function nearby(car:Car,pack?:Pack){
  const t=ctx.currentTime
  for(let i=0;i<7;i++){
   const r=pack?.[i]
   const mix=r&&r.metres>=0&&r.time===Infinity?passing(car,r):null
   let loop=voices.get(i)
   if(!mix?.level||!r){
    loop?.level.gain.setTargetAtTime(0,t,.082)
    continue
   }
   const engine=garage[r.model].engine
   const key=engine.includes('motor')?'motor':engine==='V8'?'v8':'v12'
   if(!loop||loop.key!==key){
    const data=buffers.get(key)
    if(!data)continue
    if(loop){
     loop.level.gain.setTargetAtTime(0,t,.027);loop.source.stop(t+.2)
    }
    const source=ctx.createBufferSource(),pan=ctx.createStereoPanner(),level=ctx.createGain()
    source.loop=true;source.buffer=data;level.gain.value=0
    source.connect(level).connect(pan).connect(output)
    source.start(t,((i+1)*.373%1)*data.duration)
    loop={source,level,pan,key}
    voices.set(i,loop)
   }
   const pitch=key==='motor'?.34+Math.abs(r.speed)*.019:.62+Math.abs(r.speed)*.026
   loop.source.playbackRate.setTargetAtTime(pitch*mix.doppler,t,.06)
   loop.level.gain.setTargetAtTime(mix.level*(key==='motor'?.58:1),t,.068)
   loop.pan.pan.setTargetAtTime(mix.pan,t,.048)
  }
 }
 return (car:Car,engine:string,wet:number,on:boolean,brake:boolean,pack?:Pack)=>{
  nearby(car,on?pack:undefined)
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
