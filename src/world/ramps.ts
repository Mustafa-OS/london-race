import * as T from 'three/webgpu'
import {palette} from './palette'
// Measured centreline tie-ins to dry street level. The river edge on the DTM
// includes quays several metres below these two decks.
const sections=[
 {tower:false,start:-125,stop:-148,high:8.9484,low:8.47,width:12.36},
 {tower:false,start:125,stop:220,high:8.6634,low:6.28,width:12.36},
 {tower:true,start:-163,stop:-231,high:11.4069,low:6.86,width:8.65},
 {tower:true,start:158,stop:174,high:10.1874,low:9.83,width:8.65}
]
type Section=typeof sections[number]
function elevation(r:Section,t:number){return r.high+(r.low-r.high)*t}
export function approach(x:number,z:number,across:number,along:number){
 for(const r of sections){
  const t=((r.tower?along:x+35)-r.start)/(r.stop-r.start)
  if(t<0||t>1)continue
  if(Math.abs(r.tower?across:z+11.8-.019*(x+35))<=r.width)return elevation(r,t)
 }
}
export function ramps(material:T.Material,wet:T.Material){
 const pos:number[]=[],rgb:number[]=[],indices:number[]=[]
 for(const r of sections){
  function vertex(t:number,u:number,h:number,col:number){
   const s=r.start+(r.stop-r.start)*t,y=elevation(r,t)+h
   if(r.tower)pos.push(3173.07-.36356*s+.93156*u,y,-615.04+.93156*s+.36356*u)
   else pos.push(-35+s,y,-11.8+.019*s+u)
   rgb.push(col>>16,(col>>8)&255,col&255,255)
  }
  function strip(u:number,v:number,h:number,k:number,col:number,a=0,b=1){
   const i=pos.length/3
   vertex(a,u,h,col);vertex(b,u,h,col);vertex(b,v,k,col);vertex(a,v,k,col)
   indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  const kerb=r.width-(r.tower?2.86:3.15)
  strip(-kerb,kerb,0,0,0x1c1c21)
  for(const sign of [-1,1]){
   const a=sign*kerb,b=sign*r.width
   strip(a,b,.14,.14,0x524940)
   strip(a,a,0,.14,0x807465)
   strip(b,b,.14,-8,0x756051)
   strip(a-sign*.1,a-sign*.2,.018,.018,0xccb598)
  }
  const n=Math.round(Math.abs(r.stop-r.start)/6)
  for(let i=0;i<n;i++)strip(-.07,.07,.02,.02,0xafa999,(i+.26)/n,(i+.74)/n)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 const color=Uint8Array.from(rgb),index=Uint32Array.from(indices)
 const {dry}=palette(color,index,true)
 geo.addGroup(0,dry,0);geo.addGroup(dry,index.length-dry,1)
 geo.setAttribute('color',new T.Uint8BufferAttribute(color,4,true))
 geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2))
 geo.setIndex(new T.BufferAttribute(index,1))
 const mesh=new T.Mesh(geo,[material,wet])
 mesh.receiveShadow=true
 return mesh
}
