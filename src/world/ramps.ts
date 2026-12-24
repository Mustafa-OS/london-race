import * as T from 'three/webgpu'
import {retaining,upperLane,wallBlocks} from './grade'
import {palette} from './palette'
// Measured centreline tie-ins to dry street level. The river edge on the DTM
// includes quays several metres below these two decks.
// The Strand underpass cuts a deep trench through the terrain surface
// below Lancaster Place. The upper carriageways share a continuous slab.
export const lancaster={tower:false,start:-117,stop:.21,high:14.78,low:14.87,width:10.76}
const sections:{tower:boolean,start:number,stop:number,high:number,low:number,width:number,skew?:number}[]=[
 lancaster,
 {tower:false,start:-125,stop:-148,high:8.9484,low:8.47,width:12.36},
 {tower:false,start:125,stop:225.4,high:8.6634,low:6.12,width:12.36},
 {tower:true,start:-163,stop:-232,high:11.4069,low:10.17,width:8.65,skew:-12.72},
 {tower:true,start:158,stop:174,high:10.1874,low:9.83,width:8.65}
]
type Section=typeof sections[number]
function elevation(r:Section,t:number){return r.high+(r.low-r.high)*t}
// Retain the verge that fans out between the skew northern abutment
// and the original masonry. Its outer foot meets the lower bank at 6.86m.
function verge(r:Section,t:number,distance:number){
 return elevation(r,t)-Math.min(4.07,distance)*(3.31/4.07)
}
export function approach(x:number,z:number,across:number,along:number,previousY=Infinity){
 if(x>105&&x<190&&z> -1180&&z< -1050&&previousY>12.25){
  const s=(x-175)*.475+(z+1065)*.88
  const u=(x-175)*.88-(z+1065)*.475
  const t=(s+117)/117.21
  if(t>=0&&t<=1.003&&Math.abs(u)<=10.76)return elevation(lancaster,t)
 }
 for(const r of sections){
  if(r===lancaster)continue
  const t=((r.tower?along:x+35)-r.start)/(r.stop-r.start)
  if(t<0||t>1)continue
  const local=r.tower?across-(r.skew??0)*t:z+11.8-.019*(x+35)
  if(Math.abs(local)<=r.width)return elevation(r,t)
  if(r.skew&&local>r.width&&across<=r.width)return verge(r,t,local-r.width)
 }
}
export function ramps(material:T.Material,wet:T.Material){
 const pos:number[]=[],rgb:number[]=[],indices:number[]=[]
 for(const r of sections){
  function vertex(t:number,u:number,h:number,col:number){
   const s=r.start+(r.stop-r.start)*t,y=elevation(r,t)+h
   u+=(r.skew??0)*t
   if(r===lancaster)pos.push(175+s*.475+u*.88,y,-1065+s*.88-u*.475)
   else if(r.tower)pos.push(3173.07-.36356*s+.93156*u,y,-615.04+.93156*s+.36356*u)
   else pos.push(-35+s,y,-11.8+.019*s+u)
   rgb.push(col>>16,(col>>8)&255,col&255,255)
  }
  function strip(u:number,v:number,h:number,k:number,col:number,a=0,b=1){
   const i=pos.length/3
   vertex(a,u,h,col);vertex(b,u,h,col);vertex(b,v,k,col);vertex(a,v,k,col)
   indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  // Tie the stone parapets and pedestrian guard rails into the two
  // bridge meshes. Work in ramp coordinates so each course follows its slope.
  function block(center:number,width:number,h:number,top:number,col:number,a:number,b:number){
   const u=center-width*.5,v=center+width*.5
   strip(u,v,top,top,col,a,b)
   strip(u,u,h,top,col,a,b);strip(v,v,h,top,col,a,b)
   for(const t of [a,b]){
    const i=pos.length/3
    for(const [x,k] of [[u,h],[u,top],[v,top],[v,h]])vertex(t,x,k,col)
    indices.push(i,i+1,i+2,i,i+2,i+3)
   }
  }
  if(r.skew){
   // Use short strips to follow the splayed verge exactly at its toe.
   for(let i=0;i<48;i++)for(const d of [0,4.07]){
    const index=pos.length/3
    for(const [t,outer] of [[i/48,0],[(i+1)/48,0],[(i+1)/48,1],[i/48,1]]){
     const b=Math.min(-r.skew*t,outer?(d?13:4.07):d)
     vertex(t,r.width+b,verge(r,t,b)-elevation(r,t),d?0x524940:0x756051)
    }
    indices.push(index,index+1,index+2,index,index+2,index+3)
   }
  }
  const length=Math.abs(r.start-r.stop)
  // The two-lane Palace approach is offset three metres towards the
  // Embankment. Fan its kerbs into the deck before the cycle separators.
  const north=!!r.skew,fan=north||!r.tower&&r.stop<0
  const kerb=north?5.07:r.width-(r.tower?2.86:3.15)
  const edgeAt=(sign:number,t:number)=>north?sign*(kerb+(3.27-kerb)*t):sign*kerb+(sign*(5-kerb)-3.016)*t
  const edgePaint=0xf36956
  function taper(sign:number,u:number,v:number,h:number,k:number,col:number,walk=false){
   const i=pos.length/3
   for(const t of [0,1]){
    const a=edgeAt(sign,t)
    vertex(t,a-sign*u,h,col)
    vertex(t,walk?sign*r.width:a-sign*v,k,col)
   }
   indices.push(i,i+1,i+2,i+1,i+3,i+2)
  }
  if(fan){
   if(north){
    // Retain the full asphalt deck up to the structural kerbs at
    // 5.79 m. The approach footways extend over it in a shallow taper.
    const deckEdge=r.width-2.86
    strip(-deckEdge,deckEdge,0,0,0x1c1c21)
    for(const sign of [-1,1])strip(sign*deckEdge,sign*deckEdge,0,-.53,0x756051)
   }else{
    const i=pos.length/3
    for(const t of [0,1])for(const sign of [-1,1])vertex(t,edgeAt(sign,t),0,0x1c1c21)
    indices.push(i,i+1,i+2,i+1,i+3,i+2)
   }
   // Leave the two new lanes undivided through the flare.
   for(let j=0;j<Math.floor((length+1)/6);j++){
    const k=pos.length/3
    for(const t of [(j*6+.57)/length,(j*6+2.92)/length]){
     for(const u of [-.064,.064])vertex(t,(north?0:-3.016*t)+u,.018,0xddd9cf)
    }
    indices.push(k,k+1,k+2,k+1,k+3,k+2)
   }
  }else strip(-kerb,kerb,0,0,0x1c1c21)
  for(const sign of [-1,1]){
   const a=sign*kerb,b=sign*r.width
   if(fan){
    taper(sign,0,0,.14,.14,0x524940,true)
    taper(sign,0,0,0,.14,0x807465)
    taper(sign,.1,.2,.018,.018,edgePaint)
    taper(sign,.31,.41,.018,.018,edgePaint)
   }else{
    strip(a,b,.14,.14,0x524940)
    strip(a,a,0,.14,0x807465)
   }
   strip(b,b,.14,-8,0x756051)
   if(!fan){
    const paint=r.tower?0xccb598:edgePaint
    strip(a-sign*.1,a-sign*.2,.018,.018,paint)
    strip(a-sign*.31,a-sign*.41,.018,.018,paint)
   }
   const edge=b-sign*.24
   const count=Math.ceil(length/2.93)
   for(let i=0;i<count;i++){
    const t=i/count,f=(i+1)/count
    if(r===lancaster&&(t<.23||t>.68&&t<.83))continue
    block(edge,.44,.09,.34,0x847562,t,f)
    block(edge,.48,.34,.405,0xa6977b,t+.003/length,f-.003/length)
    if(!r.tower&&r.stop<0){
     block(edge,.43,.405,1.18,i%2?0x90836c:0x847562,t+.008/length,f-.008/length)
     block(edge,.48,1.18,1.26,0x756051,t,f)
     block(edge,.54,1.26,1.375,0xa6977b,t+.006/length,f-.006/length)
    }else{
     const trim=r.tower?0x12304b:0x133630
     for(const h of [.49,1.13,1.28])block(edge,.072,h,h+.062,trim,t,f)
     for(let j=0;j<14;j++){
      const s=t+(f-t)*j/14
      block(edge,j===0?.104:.033,.403,j===0?1.415:1.285,trim,s,s+(j===0?.105:.034)/length)
     }
    }
    if(i%3===0||i===count-1){
     const s=i===count-1?f-.61/length:t,p=s+.61/length
     block(edge,.605,.08,1.485,0x756051,s,p)
     block(edge,.71,1.443,1.52,0xa6977b,s-.045/length,p+.045/length)
     block(edge,.598,1.52,1.58,0x807465,s,p)
    }
   }
   if(!r.tower&&!fan){
    for(const l of [3.22,6.57])for(let x=1;x<length-3;x+=6){
     strip(sign*(l-.06),sign*(l+.06),.019,.019,0xddd9cf,x/length,(x+2.35)/length)
    }
   }
  }
  if(fan)continue
  const n=Math.round(Math.abs(r.stop-r.start)/6)
  for(let i=0;i<n;i++)strip(-.07,.07,.02,.02,0xafa999,(i+.26)/n,(i+.74)/n)
 }
 const {c,s,x,z}=retaining
 wallBlocks((a,b,u,w,base,cap,col)=>{
  const start=pos.length/3
  for(const along of [a,b])for(const h of [base,cap])for(const offset of [u-w/2,u+w/2]){
   pos.push(x+c*along+s*offset,upperLane(along)+h,z-s*along+c*offset)
   rgb.push(col>>16,col>>8&255,col&255,255)
  }
  for(const [p,q,r,t] of [[0,1,3,2],[4,5,7,6],[0,4,6,2],[1,5,7,3],[2,6,7,3],[0,4,5,1]])
   indices.push(start+p,start+q,start+r,start+p,start+r,start+t)
 })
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
