import type {Pack} from '../game/pack'
import {raceAudio} from './raceAudio'
let effects:ReturnType<typeof raceAudio>
import {vehicleSound,type Source} from './powertrain'
import {ambience,waterSound} from './ambient'
import {inside} from '../world/tiles'
import type {Car} from '../move/car'
import type {TrafficBody} from '../world/lanes'
let surroundings:ReturnType<typeof ambience>
let ctx:AudioContext,master:GainNode,drive:ReturnType<typeof vehicleSound>
let tap:AudioBuffer,footPhase=0,last=0,parity=0
function step(t:number,v:number){
 const source=ctx.createBufferSource(),low=ctx.createBiquadFilter(),level=ctx.createGain()
 source.buffer=tap
 source.playbackRate.value=.96+(parity++%2)*.082+Math.random()*.045
 low.type='lowpass';low.Q.value=1.8
 low.frequency.setValueAtTime(1840+v*42,t)
 low.frequency.exponentialRampToValueAtTime(148,t+.081)
 level.gain.setValueAtTime(.002,t)
 level.gain.linearRampToValueAtTime(.184+v*.019,t+.007)
 level.gain.exponentialRampToValueAtTime(.001,t+.135)
 source.connect(low).connect(level).connect(master)
 source.start(t,Math.random()*1.95,.154)
}
function resumeAudio(){
 if(ctx&&ctx.state!=='running'&&ctx.state!=='closed')void ctx.resume().catch(()=>{})
}
export function sound(){
 if(ctx&&ctx.state!=='closed'){resumeAudio();return}
 ctx=new AudioContext({latencyHint:'interactive'})
 resumeAudio()
 // A device change or background tab can suspend an already-created context.
 // Resume in the gesture itself, before any asset or network awaits.
 for(const event of ['pointerdown','keydown','focus','pageshow'])window.addEventListener(event,resumeAudio,{capture:true})
 master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination)
 const data=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate)
 tap=data
 const buffer=data.getChannelData(0)
 for(let i=0;i<buffer.length;i++)buffer[i]=Math.random()-.5
 const undertone=ctx.createGain()
 undertone.gain.value=.44;undertone.connect(master)
 drive=vehicleSound(ctx,undertone,tap)
 effects=raceAudio(ctx,master)
 surroundings=ambience(ctx,master,tap)
}
export function mixSound(speed:number,kind:Source,on:boolean,throttle=0,brake=0,slip=0){
 if(!ctx)return
 const t=ctx.currentTime,v=Math.abs(speed)
 if(!on||kind==='train')surroundings(t)
 if(kind==='foot'&&on&&v>.25){
  footPhase+=Math.min(.08,t-last)*(v<2.1?v/1.72:1.02+.126*v)*2
  if(footPhase>=1){footPhase%=1;step(t,v)}
 }else footPhase=.76
 last=t
 master.gain.setTargetAtTime(on?.6:0,t,.1)
 drive(t,speed,kind,throttle,brake,slip)
}

let x=Infinity,z=Infinity,bank=0,park=false
export function mixRace(car:Car,engine:string,wet:number,on:boolean,brake:boolean,pack?:Pack,listener?:number){
 if(ctx)effects(car,engine,wet,on,brake,pack,listener)
}
export function mixStreet(c:Car,traffic:readonly TrafficBody[],insulated:boolean,camera:{matrixWorld:{elements:ArrayLike<number>}}){
 if(!ctx)return
 const p=c.position,w=c.world
 if(Math.abs(p.x-x)+Math.abs(p.z-z)>5){
  x=p.x;z=p.z
  bank=waterSound(p,w.index.water,w.places.river)
  park=w.places.parks.some(polygon=>inside(x,z,polygon))
 }
 const e=camera.matrixWorld.elements
 surroundings(ctx.currentTime,{x:p.x,z:p.z,velocity:c.velocity,angle:Math.atan2(e[8],e[10])},traffic,bank,park,insulated)
}

let railFoot=0,railTick=0,lastGate=0,lastWarn=0,lastJoin=0
function singleTone(t:number,f:number,finish:number,duration:number,gain:number){
 const osc=ctx.createOscillator(),vol=ctx.createGain()
 osc.frequency.setValueAtTime(f,t);osc.frequency.exponentialRampToValueAtTime(finish,t+duration)
 vol.gain.setValueAtTime(.0001,t);vol.gain.linearRampToValueAtTime(gain,t+.009)
 vol.gain.exponentialRampToValueAtTime(.0001,t+duration)
 osc.connect(vol).connect(master);osc.start(t);osc.stop(t+duration)
}
function railNoise(t:number,from:number,to:number,duration:number,level:number){
 const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),vol=ctx.createGain()
 src.buffer=tap
 filter.type='bandpass';filter.Q.value=1.4
 filter.frequency.setValueAtTime(from,t);filter.frequency.exponentialRampToValueAtTime(to,t+duration)
 vol.gain.setValueAtTime(.0001,t);vol.gain.linearRampToValueAtTime(level,t+.013)
 vol.gain.exponentialRampToValueAtTime(.0001,t+duration)
 src.connect(filter).connect(vol).connect(master);src.start(t,(t*7.3)%2.3,duration)
}
export function railSound(j:import('../game/journey').Journey,on:boolean){
 if(!ctx)return
 const t=ctx.currentTime
 const s=Math.min(j.speed,26)
 const volume=j.aboard?1:Math.min(1,4/Math.max(1,j.x))*(1-Math.min(1,Math.abs(j.trainOffset)/103))
 mixSound(s*volume,'train',on,.22)
 if(!on)return
 const dt=Math.max(0,Math.min(.09,t-railTick));railTick=t
 if(j.pace>.23&&(j.x<8||j.x>25||j.guided)){
  railFoot+=(j.pace*.53+.36)*dt*2
  if(railFoot>=1){step(t,j.pace);railFoot%=1}
 }
 if(Math.abs(j.x-29)<.62&&t-lastGate>1.6){
  lastGate=t;singleTone(t,1140,1165,.21,.118);railNoise(t+.07,475,124,.41,.28)
 }
 if(j.phase==='open'&&j.left<1.22&&j.left>.25&&t-lastWarn>.292){
  singleTone(t,877,877,.192,.126*volume)
  lastWarn=t
 }
 if((j.phase==='opening'||j.phase==='closing')&&j.fraction<.08&&t-lastWarn>.206){
  railNoise(t,2450,740,1.12,.194*volume)
  railNoise(t+1.14,241,122,.18,.44*volume);lastWarn=t
 }
 const position=Math.floor(j.metres/17)
 if(position!==lastJoin&&s>6&&j.moving){
  railNoise(t,247,90,.137,.46)
  railNoise(t+2.08/s,223,88,.142,.427)
 }
 lastJoin=position
}

