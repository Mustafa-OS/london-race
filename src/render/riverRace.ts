import * as T from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {patina} from './patina'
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
 function finish(){
  const mesh=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.58,metalness:.12}))
  mesh.castShadow=mesh.receiveShadow=true
  parent.add(mesh)
  for(const p of parts)p.dispose()
 }
 return {block,finish}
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
 // North entrance and projecting sign at the Queen Victoria Street
 // corner. The street and river elevations are a block apart.
 const entrance=1541.4
 block(entrance,13.5,-1277.57,6.25,4.45,.76,brick)
 for(const dx of [-2.86,-.04,2.86])block(entrance+dx,13.52,-1278.02,.27,4.4,.32,stone)
 for(const dx of [-1.45,1.45]){
  block(entrance+dx,13.27,-1277.99,2.56,3.6,.12,0x24354a)
  block(entrance+dx,13.56,-1278.08,2.32,2.78,.07,0x506579)
  block(entrance+dx,13.27,-1278.16,.07,3.53,.06,frame)
  block(entrance+dx,14.52,-1278.16,2.4,.09,.06,frame)
  for(const side of [-1,1])block(entrance+dx+.21*side,13.03,-1278.23,.045,.68,.08,0xb99b62)
 }
 block(entrance,15.61,-1278.39,7.42,.25,2.78,frame)
 block(entrance,15.74,-1278.39,7.56,.11,2.92,stone)
 block(entrance,16.61,-1279.46,6.6,1.77,.26,frame)
 block(1549.55,16.42,-1273.52,1.07,1.84,6.65,frame)
 for(const [x,y,z,a] of [[entrance,16.61,-1279.61,Math.PI],[1550.1,16.42,-1273.52,Math.PI/2]]){
  const sign=new T.Mesh(new T.PlaneGeometry(6.4,1.6),plaque)
  sign.position.set(x,y,z);sign.rotation.y=a
  root.add(sign)
 }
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
export function riverRace(scene:T.Scene){
 let building:T.Group|undefined
 return (p:T.Vector3)=>{
  const near=Math.abs(p.x-1554)<690&&Math.abs(p.z+1090)<760
  if(near&&!building)scene.add(building=school())
  if(building)building.visible=near
 }
}
