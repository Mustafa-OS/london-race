import * as T from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {stages,halfDeck,tieIn} from '../world/millenniumRace'
import {patina} from './patina'
import {roadFinish} from './wetRoad'
import type {TileWorld} from '../world/tiles'

// Batch coloured architectural parts. Keep the deck on the city's wet
// asphalt shader so spray and headlights continue across the Thames.
function kit(parent:T.Group){
 const parts:T.BufferGeometry[]=[]
 function add(g:T.BufferGeometry,c:number){
  const colour=new T.Color(c),n=g.attributes.position.count
  const v=new Float32Array(n*3)
  for(let i=0;i<n;i++)colour.toArray(v,i*3)
  parts.push(g.setAttribute('color',new T.BufferAttribute(v,3)))
 }
 function block(x:number,y:number,z:number,w:number,h:number,d:number,c:number){
  add(new T.BoxGeometry(w,h,d).translate(x,y,z),c)
 }
 function beam(a:T.Vector3,b:T.Vector3,w:number,h:number,c:number){
  const g=new T.BoxGeometry(w,h,a.distanceTo(b)+.012)
  g.lookAt(b.clone().sub(a))
  add(g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2),c)
 }
 function finish(){
  const mesh=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.58,metalness:.12}))
  mesh.castShadow=mesh.receiveShadow=true
  parent.add(mesh)
  for(const p of parts)p.dispose()
 }
 return {block,beam,finish}
}
function raceDeck(mat:T.Material,path=stages){
 const root=new T.Group(),{beam,block,finish}=kit(root)
 root.name='Millennium race deck'
 const verts:number[]=[],index:number[]=[]
 const points=path.map(([x,z,y],i)=>{
  const a=path[Math.max(0,i-1)],b=path[Math.min(i+1,path.length-1)]
  const normal=new T.Vector3(b[1]-a[1],0,a[0]-b[0]).normalize()
  const centre=new T.Vector3(x,y,z)
  for(const d of [-halfDeck,halfDeck])verts.push(...centre.clone().addScaledVector(normal,d).toArray())
  if(i){
   const j=(i-1)*2
   index.push(j,j+2,j+1,j+1,j+2,j+3)
  }
  return {normal,centre}
 })
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 g.setAttribute('uv',new T.BufferAttribute(new Uint8Array(verts.length/3*2),2,true))
 g.setIndex(index)
 const deck=new T.Mesh(g,mat)
 roadFinish(deck,mat,0x1c1c1c21)
 deck.receiveShadow=true
 root.add(deck)
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],length=a.centre.distanceTo(b.centre),n=Math.ceil(length/3)
  function at(t:number,d:number,h:number){
   const p=a.centre.clone().lerp(b.centre,t)
   p.y+=h
   return p.addScaledVector(a.normal.clone().lerp(b.normal,t),d)
  }
  if(path===stages&&i>=21&&i<points.length-1){
   for(let k=0;k<Math.ceil(length/13);k++){
    const t=k/Math.ceil(length/13),p=at(t,0,-.34)
    block(p.x,(p.y+3)/2,p.z,.71,p.y-3,.71,0x56606a)
    for(const s of [-1,1])beam(at(t,0,-2.04),at(t,s*3.6,-.33),.29,.28,0x6c818e)
   }
  }
  for(const s of [-1,1]){
   const bar=(d:number,h:number,w:number,t:number,c:number)=>beam(at(0,s*d,h),at(1,s*d,h),w,t,c)
   bar(2.07,-.21,4.16,.38,0x465764)
   bar(3.64,.019,.095,.012,0xf1efdc)
   bar(4.12,.13,.23,.28,0xaab6bd)
   bar(4.12,.52,.07,.064,0xc7d6d9)
   bar(4.12,.81,.07,.045,0x8ca8b9)
   bar(4.12,1.08,.11,.095,0xe1ecee)
   for(let k=0;k<n;k++){
    const t=k/n,u=(k+1)/n
    beam(at(t,s*4.12,.24),at(t,s*4.12,1.08),.09,.095,0x697783)
    beam(at(t,s*4.12,.24),at(u,s*4.12,1.08),.045,.045,0xa2bac4)
    beam(at(t,s*3.96,.17),at(u,s*3.96,.17),.11,.19,(k+i)%2?0x087483:0xecf6f8)
   }
  }
  for(let k=0;k<n;k+=2)beam(at(k/n,0,.018),at((k+.78)/n,0,.018),.1,.012,0xe9e6da)
 }
 finish()
 return root
}
function school(){
 const root=new T.Group(),{block,finish}=kit(root)
 root.name='City of London School'
 // West of the north landing. Riverside elevation faces south. Return
 // the brick piers along the elevated passage towards St Paul's.
 const brick=0x87513f,stone=0x948576,frame=0x453c35
 function wing(x:number,z:number,bays:number,rotation:boolean){
  function box(u:number,h:number,v:number,w:number,b:number,d:number,c:number){
   if(rotation)block(x+v,h,z-u,d,b,w,c)
   else block(x+u,h,z+v,w,b,d,c)
  }
  const len=bays*3.55
  box(len/2,14,-.3,len,19,1,brick)
  for(let j=0;j<bays;j++){
   const pos=j*3.55+1.775
   box(pos-1.65,13.9,.28,.43,19.2,.59,j%3?brick:0x6c3e32)
   for(let i=0;i<4;i++){
    const h=7.45+i*4.32
    if(i===2&&((rotation&&j>=1&&j<4)||(!rotation&&x===1530&&j>=1&&j<4)))continue
    box(pos,h,.26,2.65,3.42,.15,frame)
    box(pos,h,.355,2.39,3.2,.07,[0x425467,0x394559,0x536377,0x303e49][(i*3+j)%4])
    box(pos,h,.414,.086,3.2,.08,stone)
    box(pos,h+.73,.417,2.42,.092,.09,stone)
    box(pos,h-1.68,.43,2.9,.18,.33,stone)
   }
  }
  box(len/2,23.55,0,len+.45,.28,1.34,stone)
  box(len/2,22.93,.18,len,.1,.32,frame)
  box(len/2,10,.38,len,.3,.54,0x733929)
 }
 // Enclose the upper storeys and the return facing the north approach.
 block(1537.9,14,-1183.5,19.7,18.9,35,brick)
 block(1538,23.55,-1183.5,20.35,.28,35.6,stone)
 for(let j=0;j<5;j++)for(let k=0;k<3;k++){
  const x=1530.5+j*3.6,y=11.8+k*4.32
  block(x,y,-1201.09,2.6,3.36,.18,frame)
  block(x,y,-1201.2,2.34,3.14,.09,0x425467)
  block(x,y,-1201.27,.08,3.2,.08,stone)
  block(x,y-1.72,-1201.25,2.85,.16,.32,stone)
 }
 wing(1530,-1165.45,5,false)
 wing(1548,-1166,10,true)
 wing(1463,-1165.53,6,false)
 wing(1484.3,-1170.3,13,false)
 for(let k=0;k<3;k++){
  const x=1477+k*21
  block(x,24,-1185,9,6,15,brick)
  block(x,27,-1185,9.4,.28,15.4,frame)
  for(let i=-2;i<=2;i++)block(x+1.48*i,25.2,-1177.4,1.2,3,.25,0x455361)
 }
 const c=document.createElement('canvas');c.width=1024;c.height=256
 const pen=c.getContext('2d')!
 pen.fillStyle='#143879';pen.fillRect(0,0,1024,256)
 pen.textAlign='center';pen.fillStyle='#fff'
 pen.font='bold 87px Arial';pen.fillText('CITY OF LONDON',512,111)
 pen.font='bold 79px Arial';pen.fillText('S C H O O L',512,211)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const plaque=new T.MeshBasicMaterial({map})
 for(const side of [0,1]){
  const p=new T.Mesh(new T.PlaneGeometry(6.4,1.6),plaque)
  p.rotation.y=side*Math.PI/2
  if(side)p.position.set(1548.76,16.2,-1174.88)
  else p.position.set(1539,16.2,-1164.69)
  root.add(p)
 }
 finish()
 patina(root,'bankside')
 return root
}
export function riverRace(scene:T.Scene,w:TileWorld){
 let span:T.Group|undefined,building:T.Group|undefined
 return (p:T.Vector3)=>{
  const near=Math.abs(p.x-1554)<690&&Math.abs(p.z+1090)<760
  if(near&&!building)scene.add(building=school())
  if(near&&w.raceBridge&&w.road&&!span){
   span=raceDeck(w.road);span.add(raceDeck(w.road,tieIn));scene.add(span)
  }
  if(span)span.visible=near&&w.raceBridge
  if(building)building.visible=near
 }
}
