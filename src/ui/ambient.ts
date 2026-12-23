import {inside,type Point} from '../world/tiles'
import type {TrafficBody} from '../world/lanes'

type Pos={x:number,z:number}
type Listener=Pos&{angle:number,velocity:Pos}
const {abs,cos,sin,hypot,max,min}=Math
const clamp=(x:number)=>min(1,max(0,x))

// Distance to the actual shoreline. On a bridge, attenuate the water below
// according to listener height rather than treating it as a dry street.
export function waterSound(pos:Pos&{y:number},level:number,river:Point[][]){
 let squared=82**2
 for(const shore of river){
  if(inside(pos.x,pos.z,shore)){squared=0;break}
  let [x,z]=shore.at(-1)!
  for(const [u,v] of shore){
   const a=u-x,b=v-z,r=pos.x-x,s=pos.z-z
   const t=clamp((r*a+s*b)/(a*a+b*b||1))
   squared=min(squared,(r-a*t)**2+(s-b*t)**2)
   x=u;z=v
  }
 }
 const d=Math.sqrt(squared+(pos.y-level)**2*3)
 return (1-clamp(d/82))**2
}

export function passing(a:Listener,b:TrafficBody){
 const u=b.x-a.x,v=b.z-a.z,d=hypot(u,v)
 const lateral=(u*cos(a.angle)-v*sin(a.angle))/max(d,1.8)
 const vx=-b.speed*sin(b.angle)-a.velocity.x,vz=-b.speed*cos(b.angle)-a.velocity.z
 const approach=-(vx*u+vz*v)/max(1.8,d)
 const heavy=b.mode==='bus'||b.mode==='van'
 const speed=clamp(b.speed/10)
 const gain=clamp(1-d/46)/(1+(d*.142)**2)
 const pitch=342/(342-min(44,max(-44,approach)))
 const engine=(heavy?26:38)+(heavy?3.2:5.5)*b.speed
 const motor=b.mode==='electric'||b.mode==='bike'?0:gain*(heavy?.134:.08)*(.33+.67*speed)
 return {pan:lateral*.97,rpm:engine*pitch,gain,motor,speed,hiss:b.mode==='bike'?.027:heavy?.238:.164}
}

export function ambience(ctx:BaseAudioContext,output:AudioNode,noise:AudioBuffer){
 const bus=ctx.createGain()
 bus.gain.value=0;bus.connect(output)
 function wash(type:BiquadFilterType,seed:number,pan:number,q:number){
  const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),level=ctx.createGain(),stereo=ctx.createStereoPanner()
  level.gain.value=0
  f.type=type;f.Q.value=q
  stereo.pan.value=pan
  src.buffer=noise;src.loop=true;src.playbackRate.value=.75+seed*.12
  src.connect(f).connect(level).connect(stereo).connect(bus);src.start(0,seed)
  return (t:number,frequency:number,value:number,p:number=pan)=>{
   f.frequency.setTargetAtTime(frequency,t,.071)
   level.gain.setTargetAtTime(value,t,.108)
   stereo.pan.setTargetAtTime(p,t,.089)
  }
 }
 const far=wash('lowpass',.121,-.28,.45),air=wash('bandpass',1.662,.21,.67)
 const washLeft=wash('bandpass',.91,-.76,1),washRight=wash('lowpass',2.1,.81,1)
 const voices=Array.from({length:4},(_,index)=>{
  const source=ctx.createOscillator(),level=ctx.createGain(),stereo=ctx.createStereoPanner()
  level.gain.value=0
  source.setPeriodicWave(ctx.createPeriodicWave([0,0,0,0,0,0,0,0],[0,.5,.8,.18,.41,.23,.09,.21]))
  source.connect(level).connect(stereo).connect(bus);source.start()
  const tyres=wash('bandpass',index*.79,0,.83)
  return {id:NaN,apply(t:number,p:Listener,b?:TrafficBody){
   if(!b){
    level.gain.setTargetAtTime(0,t,.09);tyres(t,584,0)
    return
   }
   const f=passing(p,b)
   level.gain.setTargetAtTime(f.motor,t,.084)
   source.frequency.setTargetAtTime(f.rpm,t,.1)
   stereo.pan.setTargetAtTime(f.pan,t,.083)
   tyres(t,833+1143*f.speed,f.gain*f.speed*f.hiss,f.pan)
  }}
 })
 function bird(t:number,riverside:boolean,pan:number){
  const level=ctx.createGain(),stereo=ctx.createStereoPanner(),src=ctx.createOscillator()
  src.type=riverside?'triangle':'sine'
  const len=riverside?.576:.128
  const scale=.885+Math.random()*.22
  const values=riverside?[804,1227,1416,1378,1350,1420,1331,1135,812]:[3410,2916,2501,3570,4121,3478]
  for(let j=0;j<values.length;j++)src.frequency.linearRampToValueAtTime(values[j]*scale,t+j*len/(values.length-1))
  level.gain.setValueAtTime(.00001,t)
  level.gain.linearRampToValueAtTime((riverside?.013:.008)*scale,t+len*.21)
  level.gain.exponentialRampToValueAtTime(.00001,t+len)
  stereo.pan.value=pan
  src.connect(level).connect(stereo).connect(bus);src.start(t);src.stop(t+len+.03)
 }
 let next=4.1
 const closest:TrafficBody[]=[],scores:number[]=[]
 return (t:number,p?:Listener,traffic:readonly TrafficBody[]=[],water=0,park=false,insideCar=false)=>{
  bus.gain.setTargetAtTime(!p?0:insideCar?.61:1,t,.17)
  if(!p)return
  const breeze=sin(t*.882)+.51*sin(t*1.764)+.28*sin(t*.243)
  const ripples=.55+.25*sin(t*2.14)+.17*sin(t*1.37+1)+.066*sin(t*9.11)
  let proximity=0
  scores.length=closest.length=0
  for(const b of traffic){
   if(abs(b.x-p.x)>78||abs(b.z-p.z)>78)continue
   const d=(p.x-b.x)**2+(p.z-b.z)**2
   proximity+=clamp(1-d/6400)*(1+b.speed*.11)
   if(d>46**2)continue
   let score=d*(b.mode==='bike'?1.84:1)/(1+.057*b.speed)
   if(voices.some(v=>v.id===b.id))score*=.76
   let j=0
   while(j<scores.length&&score>scores[j])j++
   if(j<4){
    scores.splice(j,0,score);closest.splice(j,0,b)
    if(scores.length>4)closest.length=scores.length=4
   }
  }
  far(t,225+45*breeze,.101+clamp(proximity/18)*.097)
  air(t,766+310*breeze,(park?.047:.021)+.008*breeze)
  washLeft(t,773+156*ripples,water*(.048+.089*ripples))
  washRight(t,1223+221*breeze,water*(.085-.03*ripples))
  // Give each nearby vehicle its own voice until it leaves earshot.
  // Crossing paths shouldn't swap the two pitches and stereo positions.
  for(const v of voices)if(!closest.some(b=>b.id===v.id))v.id=NaN
  for(const b of closest)if(!voices.some(v=>v.id===b.id))voices.find(v=>isNaN(v.id))!.id=b.id
  for(const v of voices)v.apply(t,p,closest.find(b=>b.id===v.id))
  if(t>next&&(park||water>.22)){
   const shore=water>.22,pan=Math.random()*1.68-.84
   bird(t+.1,shore,pan)
   if(!shore||Math.random()>.55)bird(t+(shore?.82:.293),shore,pan*.92)
   next=t+4.91+Math.random()*(shore?10:5)
  }
 }
}
