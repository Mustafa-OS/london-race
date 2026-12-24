import * as T from 'three/webgpu'
import {uniform} from 'three/tsl'

// The render graph is compiled once. These dimensions can change without
// shader recompilation, including the local paint probe and pavement passes.
export const day=uniform(0),night=uniform(0),rain=uniform(0),waterFilm=uniform(1)
export const artificial=uniform(1),mist=uniform(0)
export const conditions={
 sunset:{label:'Afterglow',day:0,night:0,rain:0,wet:1,mist:0},
 clear:{label:'Clear day',day:1,night:0,rain:0,wet:0,mist:0},
 shower:{label:'Downpour',day:.15,night:.53,rain:1,wet:1,mist:.21},
 midnight:{label:'Midnight',day:0,night:1,rain:0,wet:.72,mist:0},
 shifting:{label:'Changing',day:0,night:0,rain:0,wet:1,mist:0},
 sunshower:{label:'Sun shower',day:.44,night:0,rain:.42,wet:.94,mist:.08},
 fog:{label:'River fog',day:.63,night:0,rain:0,wet:.59,mist:1}
}
export type Climate=keyof typeof conditions
type Weather=Omit<typeof conditions.sunset,'label'>
// Key the road separately from the sky. Warm rain arrives early even in a
// short sprint. After the overnight storm the road stays wet as the fog lifts.
const frames:[number,Weather][]=[
 [0,conditions.sunset],[6,conditions.sunset],[20,conditions.sunshower],
 [29,conditions.sunshower],[41,conditions.sunset],[73,conditions.midnight],
 [93,conditions.midnight],[113,conditions.shower],[133,conditions.shower],
 [151,{...conditions.fog,wet:1}],[170,conditions.fog],
 [191,{...conditions.clear,wet:.48}],[216,conditions.clear],[230,conditions.clear],
 [249,{...conditions.sunshower,wet:.31}],[261,conditions.sunshower],[280,conditions.sunset]
]
export const cycleLength=frames[frames.length-1][0]
const channels={day,night,rain,wet:waterFilm,mist}
const keys=Object.keys(channels) as (keyof Weather)[]
export const weatherKeys=Object.keys(conditions) as Climate[]
export const gripLoss=(key:Climate)=>conditions[key].rain*.65+conditions[key].wet*.35
export function climate(){
 let key:Climate=weatherKeys.find(k=>k===localStorage.getItem('lr.weather'))??'sunset'
 let elapsed=0
 const changing={...conditions.sunset}
 function set(next:Climate,snap=false){
  if(!weatherKeys.includes(next))return
  key=next;elapsed=0
  if(snap)update(0,false,true)
 }
 function update(dt:number,drive:boolean,snap=false,roomClock?:number){
  let def:Weather=conditions[key]
  if(key==='shifting'){
   if(roomClock!==undefined)elapsed=Math.max(0,roomClock)%cycleLength
   else if(drive)elapsed=(elapsed+dt)%cycleLength
   let i=1
   while(frames[i][0]<elapsed)i++
   const [start,a]=frames[i-1],[end,b]=frames[i]
   const weight=T.MathUtils.smoothstep(elapsed,start,end)
   for(const k of keys)changing[k]=T.MathUtils.lerp(a[k],b[k],weight)
   def=changing
  }
  // Preserve the soft transition when switching presets. During the race
  // evaluate the timeline directly, independent of frame rate and pauses.
  const blend=snap||key==='shifting'&&elapsed>=6?1:1-Math.exp(-dt*2.7)
  for(const k of keys){
   const u=channels[k],t=def[k]
   if(u.value!==t){
    const v=T.MathUtils.lerp(u.value,t,blend)
    u.value=Math.abs(t-v)<.001?t:v
   }
  }
  artificial.value=1-.962*day.value+.48*night.value
  return waterFilm.value*.35+rain.value*.65
 }
 update(0,false,true)
 return {set,update,get key(){return key},save(){localStorage.setItem('lr.weather',key)}}
}

// Vertical sheets would slide with the camera. Keep each streak anchored in
// world space and recycle it only at the boundary of a surrounding volume.
export function shower(scene:T.Scene){
 const n=5120
 const pos=new T.BufferAttribute(new Float32Array(n*6),3).setUsage(T.DynamicDrawUsage)
 const color=new T.BufferAttribute(new Float32Array(n*8),4).setUsage(T.DynamicDrawUsage)
 const g=new T.BufferGeometry()
 g.setAttribute('position',pos);g.setAttribute('color',color)
 const mat=new T.LineBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const lines=new T.LineSegments(g,mat)
 lines.layers.set(1);lines.frustumCulled=false
 lines.name='Passing shower';lines.visible=false
 scene.add(lines)
 const seed=new Float32Array(n*4)
 let r=54712,clock=0,windX=0,windZ=0
 for(let i=0;i<seed.length;i++)seed[i]=((r=Math.imul(1664525,r)+1013904223>>>0)/4294967296)
 const wrap=(n:number,w:number)=>n-w*Math.floor(n/w)
 return (p:T.Vector3,velocity:T.Vector3,dt:number)=>{
  lines.visible=rain.value>.013
  if(!lines.visible)return
  clock+=dt
  const count=Math.floor(n*rain.value)
  g.setDrawRange(0,count*2)
  const gust=.5+.33*Math.sin(clock*1.24)+.17*Math.cos(clock*3.017)
  const driftX=1.26+gust*5.84,driftZ=-1.97+Math.sin(clock*.877)*2.08
  windX+=driftX*dt;windZ+=driftZ*dt
  const warm=(1-night.value)*(1-rain.value)
  const r=.66+.35*warm,b=1-.31*warm
  // At top speed a single long streak crossing the chase camera would
  // dominate the frame. Shorten the exposure and taper nearby drops.
  const exposure=1/(1+.009*velocity.length())
  for(let i=0;i<count;i++){
   const j=i*4,k=i*2,size=seed[j+3]
   const near=i%8===0
   const width=near?18:48,height=near?13:24
   const speed=7.5+size*8
   const u=wrap(seed[j]*width+windX-p.x,width)-width*.5
   const v=wrap(seed[j+2]*width+windZ-p.z,width)-width*.5
   const h=wrap(seed[j+1]*height-clock*speed-p.y,height)-height*.4
   const x=p.x+u,y=p.y+h,z=p.z+v
   const shutter=(.012+.017*size)*exposure*(near?.69:1)
   pos.setXYZ(k,x,y,z);pos.setXYZ(k+1,x+(velocity.x-driftX)*shutter,y+speed*shutter,z+(velocity.z-driftZ)*shutter)
   const sq=u*u+v*v+h*h
   const distanceFade=Math.min(1,sq*.154)*Math.max(0,1-sq/(near?75:552))
   const alpha=distanceFade*(.093+.254*size)*(.78+.43*gust)
   color.setXYZW(k,r,.81,b,alpha);color.setXYZW(k+1,r,.81,b,0)
  }
  pos.needsUpdate=color.needsUpdate=true
 }
}
