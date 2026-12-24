import * as T from 'three/webgpu'
import {uniform} from 'three/tsl'

// The render graph is compiled once. These dimensions can change without
// shader recompilation, including the local paint probe and pavement passes.
export const day=uniform(0),night=uniform(0),rain=uniform(0),waterFilm=uniform(1)
export const artificial=uniform(1)
export const conditions={
 sunset:{label:'Afterglow',day:0,night:0,rain:0,wet:1},
 clear:{label:'Clear day',day:1,night:0,rain:0,wet:0},
 shower:{label:'Downpour',day:.15,night:.53,rain:1,wet:1},
 midnight:{label:'Midnight',day:0,night:1,rain:0,wet:.72},
 shifting:{label:'Changing',day:0,night:0,rain:0,wet:1}
}
export type Climate=keyof typeof conditions
const cycle:Climate[]=['sunset','midnight','shower','clear']
export const weatherKeys=Object.keys(conditions) as Climate[]
export const gripLoss=(key:Climate)=>conditions[key].rain*.65+conditions[key].wet*.35
export function climate(){
 let key:Climate=weatherKeys.find(k=>k===localStorage.getItem('lr.weather'))??'sunset'
 let stage=0,elapsed=0
 function set(next:Climate,snap=false){
  if(!weatherKeys.includes(next))return
  key=next;stage=elapsed=0
  if(snap)update(0,false,true)
 }
 function update(dt:number,drive:boolean,snap=false){
  if(drive&&key==='shifting'){
   elapsed+=dt
   if(elapsed>=70){elapsed-=70;stage=(stage+1)%cycle.length}
  }
  const def=conditions[key==='shifting'?cycle[stage]:key]
  const blend=snap?1:1-Math.exp(-dt*(key==='shifting'?.145:2.7))
  for(const [u,t] of [[day,def.day],[night,def.night],[rain,def.rain],[waterFilm,def.wet]] as const){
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
 const n=3700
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
 let r=54712,clock=0
 for(let i=0;i<seed.length;i++)seed[i]=((r=Math.imul(1664525,r)+1013904223>>>0)/4294967296)
 const wrap=(n:number,w:number)=>n-w*Math.floor(n/w)
 return (p:T.Vector3,velocity:T.Vector3,dt:number)=>{
  lines.visible=rain.value>.013
  if(!lines.visible)return
  clock=(clock+dt)%65536
  const count=Math.floor(n*rain.value)
  g.setDrawRange(0,count*2)
  const driftX=3.46+Math.sin(clock*.52)*1.22
  for(let i=0;i<count;i++){
   const j=i*4,k=i*2
   const speed=9+seed[j+3]*7
   const u=wrap(seed[j]*46+clock*3.46-Math.cos(clock*.52)*2.35-p.x,46)-23
   const v=wrap(seed[j+2]*46-clock*1.96-p.z,46)-23
   const h=wrap(seed[j+1]*23-clock*speed-p.y,23)-7
   const x=p.x+u,y=p.y+h,z=p.z+v
   const shutter=.011+.009*seed[j+3]
   pos.setXYZ(k,x,y,z);pos.setXYZ(k+1,x+(velocity.x-driftX)*shutter,y+speed*shutter,z+(velocity.z+1.96)*shutter)
   const sq=u*u+v*v+h*h
   const alpha=Math.min(1,sq*.29)*Math.max(0,1-sq/480)*(.07+.22*seed[j+3])
   color.setXYZW(k,.58,.722,1,alpha);color.setXYZW(k+1,.62,.79,1,0)
  }
  pos.needsUpdate=color.needsUpdate=true
 }
}
