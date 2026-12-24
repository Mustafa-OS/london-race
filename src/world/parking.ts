import * as T from 'three/webgpu'
import {parkedBike} from '../move/bike'
import {bays,finishFor} from '../render/parked'
import {radial} from '../render/post'
import type {Mode} from '../move/options'
import type {Player} from '../move/drive'
import type {Point,TileWorld} from './tiles'

export type Parked={id:string,mode:Mode,position:T.Vector3,angle:number}
const modes:Mode[]=['hatch','sport','taxi','electric','bike','boat']

// Batch static club vehicles by model. Removing one from a bay must not
// allocate a second GLB or leave brake sprites or the rider in the road.
export function bodyGeometry(root:T.Object3D){
 const p:number[]=[],n:number[]=[],c:number[]=[],tri:number[]=[]
 const pos=new T.Vector3(),normal=new T.Vector3()
 root.updateMatrixWorld(true)
 const local=new T.Matrix4().copy(root.matrixWorld).invert()
 function read(o:T.Object3D){
  if(o.name==='Rider'||o.userData.effect)return
  if(o instanceof T.Mesh){
   const m=o.material
   if(!Array.isArray(m)&&m.color&&(!m.transparent||m.opacity>.32)&&!m.map){
    const g=o.geometry as T.BufferGeometry
    const transform=new T.Matrix4().multiplyMatrices(local,o.matrixWorld)
    const normals=new T.Matrix3().getNormalMatrix(transform)
    const start=p.length/3
    const {position,normal:ns,color}=g.attributes
    const col=m.color as T.Color
    for(let j=0;j<position.count;j++){
     pos.fromBufferAttribute(position,j).applyMatrix4(transform)
     p.push(pos.x,pos.y,pos.z)
     if(ns)normal.fromBufferAttribute(ns,j).applyNormalMatrix(normals)
     else normal.set(0,1,0)
     n.push(normal.x,normal.y,normal.z)
     c.push(col.r*(color?color.getX(j):1),col.g*(color?color.getY(j):1),col.b*(color?color.getZ(j):1))
    }
    const count=g.index?.count??position.count
    for(let j=0;j<count;j++)tri.push(start+(g.index?g.index.getX(j):j))
   }
  }
  for(const ch of o.children)read(ch)
 }
 read(root)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geo.setAttribute('normal',new T.Float32BufferAttribute(n,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
 geo.setIndex(tri)
 geo.computeBoundingBox()
 return geo
}

export function stock(w:TileWorld,at:T.Vector3,r:number){
 const rows:Parked[]=[]
 for(let i=Math.floor((at.x-r)/250);i<=Math.floor((at.x+r)/250);i++){
  for(let j=Math.floor((at.z-r)/250);j<=Math.floor((at.z+r)/250);j++){
   const items=w.loaded.get(i+'_'+j)?.props
   if(!items)continue
   for(const [kind,x,y,z,angle] of items){
    if((x-at.x)**2+(z-at.z)**2>r*r)continue
    const id=kind+'@'+x+'/'+z
    if(kind==='dock'||kind==='dock2'||kind==='extension'||kind==='cycle'){
     const n=kind==='dock'?6:2
     for(let k=0;k<n;k++){
      if(n===6&&(Math.floor(x+z)+k)%3===0)continue
      const s=(k-(n-1)*.5)*.8+(kind==='cycle'?.151:0),u=Math.sin(angle),v=Math.cos(angle)
      const position=new T.Vector3(x+v*s+u*.93,y,z-u*s+v*.93)
      const surface=w.contact?.(position.x,position.z,y)
      if(surface&&Math.abs(surface.y-y)<.785)position.y=surface.y
      rows.push({id:id+'#'+k,mode:'bike',position,angle})
     }
    }else if(modes.includes(kind as Mode))rows.push({id,mode:kind as Mode,position:new T.Vector3(x,y,z),angle})
   }
  }
 }
 return rows
}

export function parking(scene:T.Scene,w:TileWorld,player:Pick<Player,'rigs'>){
 const detail=bays(scene)
 const list=new Map<Mode,T.InstancedMesh>()
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.283,metalness:.37,side:T.DoubleSide})
 const drop=new T.InstancedMesh(new T.PlaneGeometry().rotateX(-Math.PI/2),
  new T.MeshBasicMaterial({map:radial(),transparent:true,depthWrite:false,color:0x090812,opacity:.98}),168)
 drop.frustumCulled=false
 drop.count=0
 scene.add(drop)
 function batch(mode:Mode){
  if(!list.has(mode)){
   const rig=player.rigs[mode]
   const mesh=new T.InstancedMesh(bodyGeometry('low' in rig?rig.low:mode==='bike'?parkedBike():rig.root),mat,mode==='bike'?120:58)
   mesh.count=0
   mesh.frustumCulled=false
   mesh.castShadow=mesh.receiveShadow=true
   mesh.name='Club '+mode
   scene.add(mesh)
   list.set(mode,mesh)
  }
  return list.get(mode)!
 }
 const start=new T.Vector3(Infinity,0,Infinity),temp=new T.Object3D()
 const color=new T.Color()
 const taken=new Set<string>()
 const extras=new Map<string,Parked>()
 const saved=new Map<string,Parked>()
 let nearby:Parked[]=[]
 let revision=-1,terrain=-1
 function refresh(){start.x=Infinity}
 let permit:((x:number,z:number)=>boolean)|undefined
 function reserve(course?:Point[]){
  refresh()
  if(!course){permit=undefined;return}
  const area=new Map<number,Point[]>()
  const cell=(x:number,z:number)=>Math.floor(x/14)*65536+Math.floor(z/14)
  for(let i=1;i<course.length;i++){
   const [x,z]=course[i-1],[a,b]=course[i],n=Math.max(1,Math.ceil(Math.hypot(a-x,b-z)/2))
   for(let j=0;j<=n;j++){
    const u=x+(a-x)*j/n,v=z+(b-z)*j/n
    for(let k=-1;k<=1;k++)for(let l=-1;l<=1;l++){
     const id=cell(u,v)+k*65536+l
     let bin=area.get(id)
     if(!bin)area.set(id,bin=[])
     bin.push([u,v])
    }
   }
  }
  permit=(x,z)=>!area.get(cell(x,z))?.some(([u,v])=>(u-x)**2+(v-z)**2<6.4**2)
 }
 function update(p:T.Vector3){
  if((p.x-start.x)**2+(p.z-start.z)**2<25&&w.loaded.size===revision&&terrain===w.terrainVersion)return
  start.copy(p)
  revision=w.loaded.size;terrain=w.terrainVersion
  detail.reset()
  for(const m of list.values())m.count=0
  drop.count=0
  nearby=stock(w,p,167).filter(v=>!taken.has(v.id))
  for(const v of extras.values())if(!taken.has(v.id)&&v.position.distanceToSquared(p)<167**2)nearby.push(v)
  for(const v of saved.values())if(v.position.distanceToSquared(p)<167**2)nearby.push(v)
  if(permit)nearby=nearby.filter(v=>v.mode==='boat'||permit!(v.position.x,v.position.z))
  nearby.sort((a,b)=>a.position.distanceToSquared(p)-b.position.distanceToSquared(p))
  for(const {position,angle,mode,id} of nearby){
   const bike=mode==='bike',boat=mode==='boat'
   if(bike&&position.distanceToSquared(p)>94**2)continue
   const mesh=batch(mode)
   if(mesh.count>=mesh.instanceMatrix.count)continue
   const {x,y,z}=position
   const dx=Math.sin(angle),dz=Math.cos(angle)
   const slope=(u:number,v:number,d:number)=>{
    function level(t:number){
     const q=w.contact(x+u*t,z+v*t,y)
     return q&&Math.abs(q.y-y)<.47?q.y:w.surface(x+u*t,z+v*t,y).y
    }
    const a=level(d),b=level(-d)
    return Math.abs(b-a)<(bike?.65:.42)?Math.atan2(b-a,d*2):0
   }
   temp.rotation.set(boat?0:slope(dx,dz,bike?.586:1.347),angle,bike||boat?0:-slope(dz,-dx,.876),'YXZ')
   temp.position.copy(position)
   temp.scale.set(1,1,1);temp.updateMatrix()
   if(!detail.show(mode,id,player.rigs[mode].root,position.distanceToSquared(p),temp)){
    mesh.setMatrixAt(mesh.count,temp.matrix)
    color.setHex(bike||boat?0xffffff:finishFor(id))
    mesh.setColorAt(mesh.count,color);mesh.count++
   }
   if(!boat&&drop.count<drop.instanceMatrix.count){
    temp.scale.set(bike?1.37:4.29,1,bike?3.38:7.37)
    temp.position.y+=.04;temp.updateMatrix()
    drop.setMatrixAt(drop.count++,temp.matrix)
   }
  }
  for(const mesh of [...list.values(),drop]){
   mesh.visible=!!mesh.count
   mesh.instanceMatrix.needsUpdate=true
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
  }
 }
 return {update,refresh,reserve,taken,saved,extras,get nearby(){return nearby}}
}
export type Parking=ReturnType<typeof parking>
