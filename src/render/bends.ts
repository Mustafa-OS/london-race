import * as T from 'three/webgpu'
import {paceNotes} from '../game/progress'
import {direction} from '../game/race'
import type {Survey} from '../game/rounds'
import type {Car} from '../move/car'

type Ground=(x:number,z:number,h:number)=>number
export function signsFor(s:Survey){
 return paceNotes(s).filter(turn=>Math.abs(turn.bend)>.65&&turn.at>17&&turn.at<s.last-16).map(turn=>{
  const i=turn.at
  const angle=direction(s.at(i-18),s.at(i))
  const side=Math.sign(turn.bend)
  const [x,z]=s.at(i)
  // Mark the continuation of the approach, on the outside of the bend.
  const normal=angle-turn.bend*.32
  const across=normal+side*Math.PI*.5
  const candidates=[7.6,6.25,5.1,4.12].map(offset=>({
   x:x-Math.sin(across)*offset,z:z-Math.cos(across)*offset
  }))
  return {i,side,angle:normal,candidates}
 })
}

function printed(finish:boolean){
 const c=document.createElement('canvas')
 c.width=finish?1536:768;c.height=256
 const g=c.getContext('2d')!
 g.fillStyle='#101421';g.fillRect(0,0,c.width,256)
 g.fillStyle='#eaff39'
 g.fillRect(0,0,c.width,9);g.fillRect(0,247,c.width,9)
 if(finish){
  for(let r=0;r<5;r++)for(let i=0;i<8;i++)if((i+r)%2===0){
   for(const side of [0,1])g.fillRect(26+i*44+side*1132,18+r*44,44,44)
  }
  g.fillStyle='#fff'
  g.font='italic 1000 186px Arial'
  g.textAlign='center'
  g.fillText('FINISH',760,198)
 }else for(let j=0;j<4;j++){
  g.beginPath()
  for(const [x,y] of [[0,30],[92,30],[171,128],[92,226],[0,226],[78,128]])g.lineTo(j*189+x+13,y)
  g.fill()
 }
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 return new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false})
}

export function finishArch(){
 const root=new T.Group()
 const tube=new T.MeshStandardMaterial({color:0x37394a,roughness:.32,metalness:.71})
 const bright=new T.MeshBasicMaterial({color:new T.Color(2,2.1,.52)})
 const box=new T.BoxGeometry()
 const parts=new T.InstancedMesh(box,tube,124)
 const lamps=new T.InstancedMesh(box,bright,14)
 const helper=new T.Object3D()
 parts.count=lamps.count=0
 function bar(x:number,y:number,z:number,w:number,h:number,d:number,angle=0,lit=false){
  const obj=lit?lamps:parts
  helper.position.set(x,y,z);helper.rotation.z=angle;helper.scale.set(w,h,d);helper.updateMatrix()
  obj.setMatrixAt(obj.count++,helper.matrix)
 }
 for(const side of [-1,1]){
  const x=side*5.93
  bar(x,.21,0,.89,.42,.89)
  for(const b of [-1,1]){
   for(const z of [-.21,.21])bar(x+b*.255,2.94,z,.079,5.88,.079)
   for(let j=0;j<10;j++)bar(x,.48+j*.55,b*.2,.065,.759,.061,j%2?.745:-.745)
  }
  bar(x,3,-.27,.06,5.46,.043,0,true)
 }
 for(const z of [-.21,.21]){
  for(const y of [4.56,6.06])bar(0,y,z,12.67,.1,.1)
  for(let j=0;j<12;j++)bar(-5.5+j,5.31,z,.067,1.81,.051,j%2?.589:-.589)
 }
 for(let j=0;j<10;j++)bar(-5.4+1.2*j,4.485,0,.9,.071,.101,0,true)
 const banner=new T.Mesh(new T.PlaneGeometry(12.59,1.55),printed(true))
 banner.position.set(0,5.31,.3)
 root.add(parts,lamps,banner)
 return root
}

export function corners(root:T.Group,c:Car,ground:Ground){
 const printable=printed(false)
 const sign=new T.PlaneGeometry(3.63,1.21)
 const face=new T.InstancedMesh(sign,printable,12)
 const leg=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({color:0x252b36,metalness:.49}),24)
 root.add(face,leg)
 face.frustumCulled=leg.frustumCulled=false
 const o=new T.Object3D()
 let prior:Survey|undefined,notes:ReturnType<typeof signsFor>=[]
 let version=-1,last=-1
 return (s:Survey,index:number)=>{
  if(prior!==s){prior=s;notes=signsFor(s);last=-1}
  const bucket=Math.floor(index/8)
  if(bucket===last&&version===c.world.terrainVersion)return
  last=bucket;version=c.world.terrainVersion
  face.count=leg.count=0
  for(const turn of notes){
   const {i,side,angle}=turn
   if(i<index-22||i>index+164||face.count>=12)continue
   const [x,z]=s.at(i)
   if(!c.world.readyAt({x,z}))continue
   const h=ground(x,z,c.position.y)
   for(const p of turn.candidates){
    const y=ground(p.x,p.z,h)
    if(Math.abs(y-h)>.49||c.blocked?.(p.x,y+.61,p.z,1.85,1.65))continue
    if(c.world.wet(p.x,p.z)&&c.world.surface(p.x,p.z,h,true).kind!==1)continue
    const u=Math.cos(angle),v=-Math.sin(angle)
    // Omit signs crossing the inside line on folds and hairpins.
    let clear=true
    for(let k=i-20;k<=i+20;k+=2){
     const q=s.at(k)
     if(Math.hypot(q[0]-p.x,q[1]-p.z)<3.7){clear=false;break}
    }
    if(!clear)continue
    o.rotation.y=angle
    o.position.set(p.x,y+1.29,p.z)
    // Rotate the print in its own plane so the face is never mirrored.
    o.rotation.z=side>0?0:Math.PI
    o.scale.setScalar(1);o.updateMatrix()
    face.setMatrixAt(face.count++,o.matrix)
    for(const t of [-1.39,1.39]){
     o.position.set(p.x+t*u,y+.772,p.z+t*v)
     o.scale.set(.078,1.79,.078);o.updateMatrix()
     leg.setMatrixAt(leg.count++,o.matrix)
    }
    break
   }
  }
  face.instanceMatrix.needsUpdate=leg.instanceMatrix.needsUpdate=true
 }
}
