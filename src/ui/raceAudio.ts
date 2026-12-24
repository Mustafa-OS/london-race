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
export function passing(car:Pick<Car,'angle'|'position'|'velocity'>,r:Pick<Pack[number],'x'|'z'|'angle'|'speed'>,listener=car.angle){
 const dx=r.x-car.position.x,dz=r.z-car.position.z
 const dist=Math.max(1,Math.hypot(dx,dz))
 const pan=(dx*Math.cos(listener)-dz*Math.sin(listener))/dist
 const closing=((car.velocity.x+Math.sin(r.angle)*r.speed)*dx+
  (car.velocity.z+Math.cos(r.angle)*r.speed)*dz)/dist
 const doppler=343/(343-Math.max(-60,Math.min(60,closing)))
 const level=clamp(1-dist/43)**2*(.09+.19*clamp(Math.abs(r.speed)/20))
 return {pan:pan*.92,doppler,level}
}

// Relative blend, tape speed and presence for the existing Sound takes.
const engines:Record<string,readonly [number,number,number,number]>={
 V8:[.79,.16,.97,182],V10:[.34,.64,1.125,467],V12:[.23,.76,1,360],
 'Flat six':[.55,.42,1.048,264],'Straight six':[.39,.58,.921,308],V6:[.61,.37,1.161,222],
 'Dual motor':[0,0,1,825]
}
export function voice(engine:string){return engines[engine]??engines.V8}

// Repeated door rubbing is one audible contact. Keep the attack of the
// recording for a light tap and let the debris tail through on a hard hit.
export function impactCue(strength:number,elapsed:number,previous:number){
 const s=clamp(strength)
 if(elapsed<.09||elapsed<.32+.24*previous&&s<previous+.23)return
 return {volume:.085+1.575*s**1.35,rate:1.31-.5*s,fade:.055+.67*s*s}
}

// A single bank is shared between all twelve cars. Only the first user
// gesture starts a context and requests the recordings.
export function raceAudio(ctx:AudioContext,output:GainNode){
 const loops=new Map<Effect,Loop>(),buffers=new Map<Effect,AudioBuffer>()
 const gears=transmission(),boxes=Array.from({length:7},()=>transmission())
 const bus=ctx.createGain(),presence=ctx.createBiquadFilter(),limit=ctx.createDynamicsCompressor()
 presence.type='peaking';presence.Q.value=.78;presence.gain.value=2.25
 presence.connect(bus)
 limit.threshold.value=-8;limit.knee.value=8;limit.ratio.value=3.6
 limit.attack.value=.004;limit.release.value=.19
 bus.connect(limit).connect(output)
 // Short, low-passed reflections from the nearest facades. Open bridges
 // and parks keep a dry mix. No feedback path or changing delay pitch.
 function bounce(seconds:number,pan:number){
  const delay=ctx.createDelay(.15),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),side=ctx.createStereoPanner()
  delay.delayTime.value=seconds;filter.frequency.value=3040;filter.Q.value=.35
  gain.gain.value=0;side.pan.value=pan
  bus.connect(delay).connect(filter).connect(gain).connect(side).connect(limit)
  return gain.gain
 }
 const left=bounce(.043,-.83),right=bounce(.067,.83)
 let scan=0
 let hit=0,burst=false,next=0,lastImpact=-Infinity,severity=0
 for(const key of names){
  void fetch('/art/fx-'+key+'.wav').then(async res=>{
   if(!res.ok)throw Error(String(res.status))
   const buffer=await ctx.decodeAudioData(await res.arrayBuffer())
   buffers.set(key,buffer)
   if(key==='impact'||key==='boost')return
   const source=ctx.createBufferSource(),level=ctx.createGain()
   source.buffer=buffer;source.loop=true
   level.gain.value=0;source.connect(level).connect(key==='v8'||key==='v12'||key==='idle'?presence:bus)
   loops.set(key,{level,source})
   source.start()
  }).catch(()=>console.warn('Audio sample unavailable',key))
 }
 function play(key:Effect,volume:number,pitch:number,pan=0,fade?:number){
  const buffer=buffers.get(key)
  if(!buffer)return
  const src=ctx.createBufferSource(),level=ctx.createGain(),stereo=ctx.createStereoPanner()
  src.buffer=buffer;src.playbackRate.value=pitch
  level.gain.value=volume;stereo.pan.value=Math.min(1,Math.max(-1,pan))
  src.connect(level).connect(stereo).connect(bus)
  if(fade!==undefined){
   const end=ctx.currentTime+fade
   level.gain.setValueAtTime(volume,end)
   level.gain.exponentialRampToValueAtTime(.0001,end+.14)
  }
  src.start()
 }
 function mix(key:Effect,gain:number,rate:number){
  const loop=loops.get(key)
  if(!loop)return
  loop.level.gain.setTargetAtTime(gain,ctx.currentTime,.043)
  loop.source.playbackRate.setTargetAtTime(rate,ctx.currentTime,.066)
 }
 const voices=new Map<number,Loop&{key:Effect,pan:StereoPannerNode}>()
 function nearby(car:Car,listener:number,pack?:Pack){
  const t=ctx.currentTime
  for(let i=0;i<7;i++){
   const r=pack?.[i]
   const mix=r&&r.metres>=0&&r.time===Infinity?passing(car,r,listener):null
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
    source.connect(level).connect(pan).connect(bus)
    source.start(t,((i+1)*.373%1)*data.duration)
    loop={source,level,pan,key}
    voices.set(i,loop)
   }
   const {rpm,cut}=boxes[i](t,r.speed,key==='motor'?'electric':'sport',r.braking?0:1,0)
   const pitch=key==='motor'?.34+Math.abs(r.speed)*.019:voice(engine)[2]*(.53+rpm/8070)
   loop.source.playbackRate.setTargetAtTime(pitch*mix.doppler,t,.06)
   loop.level.gain.setTargetAtTime(mix.level*(key==='motor'?.58:(.58+.42*cut)*(r.braking?.61:r.plan.active?1.27:1)),t,.068)
   loop.pan.pan.setTargetAtTime(mix.pan,t,.048)
  }
 }
 return (car:Car,engine:string,wet:number,on:boolean,brake:boolean,pack?:Pack,listener=car.angle)=>{
  nearby(car,listener,on?pack:undefined)
  const electric=engine.toLowerCase().includes('electric')||engine.toLowerCase().includes('motor')
  const t=ctx.currentTime,v=Math.abs(car.speed),mode=electric?'electric':'sport'
  const {rpm,load,cut}=gears(t,car.speed,mode,car.throttle,car.slip)
  const rev=clamp((rpm-1020)/6130)
  const gain=(.29+.61*load+.16*rev)*(.61+.39*cut)*clamp(v/5+.2*load)
  const [bass,treble,pitch,hz]=voice(engine)
  presence.frequency.setTargetAtTime(hz*(1+rev*.43),t,.087)
  if(on&&t>=scan){
   scan=t+.18
   const x=Math.cos(listener),z=-Math.sin(listener),p=car.position
   const echo=(s:number)=>car.world.solid(p.x+s*x*8,p.z+s*z*8,1)?.165:
    car.world.solid(p.x+s*x*16,p.z+s*z*16,1)?.097:0
   left.setTargetAtTime(echo(-1),t,.14);right.setTargetAtTime(echo(1),t,.14)
  }
  mix('idle',electric?0:.56*(1-clamp(v/10)),(.88+.54*rev)*pitch)
  mix('v8',electric?0:gain*bass,(.64+rev*.98)*pitch)
  mix('v12',electric?0:gain*treble,(.57+rev*.65)*pitch)
  mix('motor',electric?.21*gain:0,.35+v/54)
  mix('spray',wet*clamp(v/28)*.33,.69+.016*v)
  mix('skid',clamp((Math.abs(car.slip)-.056)*3.25+(brake?.19:0))*clamp((v-4)/9)*.8,.77+v*.009)
  const impact=car.impact
  if(hit!==impact.id){
   hit=impact.id
   const cue=impactCue(impact.strength,t-lastImpact,severity)
   if(on&&cue&&performance.now()-impact.time<280&&buffers.has('impact')){
    lastImpact=t;severity=impact.strength
    play('impact',cue.volume,cue.rate,-impact.side*.7*Math.cos(listener-car.angle),cue.fade)
   }
  }
  if(on&&car.boost.active&&!burst&&t>=next){
   play('boost',.81,1)
   next=t+.94
  }
  burst=car.boost.active
 }
}
