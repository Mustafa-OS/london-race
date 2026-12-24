import * as T from 'three/webgpu'
import {crossings} from './crossings'
import {capsules} from './capsules'
import {roadFinish} from '../render/wetRoad'
import {patina} from '../render/patina'
import {loader} from '../render/westminster'
import type {TileWorld} from './tiles'
export const landmarks:Record<string,[string,number,number]>={
 eye:['London Eye',104.08,-293.24],hyde:['Hyde Park',-2436.48,-457.65],james:["St James's Park",-820.19,-253.82],
 palace:['Buckingham Palace',-1474.45,31.61],abbey:['Westminster Abbey',-421.45,158.39],piccadilly:['Piccadilly Circus',-926.22,-1007.79],trafalgar:['Trafalgar Square',-481.26,-769.6],
 pauls:["St Paul's",1556.8,-1493],shard:['The Shard',2403.7,-478.1],millennium:['Millennium Bridge',1553.9,-1026],tate:['Tate Modern',1503,-837],
 fortress:['Tower of London',3116,-898.3],towerbridge:['Tower Bridge',3173.07,-615.04]
}
// Keep the full hand-built model for close views and swap only after
// the replacement has loaded. The largest parks extend far from their pin.
export const horizon:Record<string,number>={palace:630,abbey:500,james:820,piccadilly:540,trafalgar:580,fortress:610,pauls:590,towerbridge:690,hyde:1600,millennium:690,arch:470}
const model=async (name:string)=>(await loader.loadAsync('/art/'+name+'.glb')).scene
export async function icons(scene:T.Scene,world:TileWorld){
 const centre=new T.Group()
 centre.position.set(104.08,71,-293.24);centre.rotation.y=-.104
 const [rim,pod,support]=await Promise.all(['rim','capsule','eye'].map(model))
 centre.add(rim);scene.add(centre,patina(support,'wheel'))
 const movePods=capsules(centre,pod)
 const loaded=new Map<string,Promise<T.Group>>()
 const displayed=new Map<string,T.Group>()
 const requested=new Map<string,string>()
 const rows=Object.entries(landmarks).filter(([id])=>id!=='eye')
 rows.push(['arch',['Wellington Arch',-2054.95,-148.59]])
 rows.push(['moored-east',['Belfast',2757,-722]])
 rows.push(['moored-west',['Embankment',235,-745]])
 for(const {id,x,z,u,v} of crossings)rows.push(['span-'+id,[id,(x+u)/2,(z+v)/2]])
 function loadPark(asset:string){
  if(!loaded.has(asset))loaded.set(asset,model(asset).then(m=>{
   m.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=o.receiveShadow=true})
   m.userData.reflect=true
   m.name=asset;m.visible=false;scene.add(m)
   return m
  }))
  return loaded.get(asset)!
 }
 function stream(p:T.Vector3,initial=false){
  const pending:Promise<unknown>[]=[]
  for(const [id,[,x,z]] of rows){
   const d=Math.hypot(x-p.x,z-p.z)
   const span=id.startsWith('span-')
   const wanted=initial?d<520:d<(id==='shard'?3300:span?1530:1750)
   const asset=d>horizon[id]?id+'-horizon':id
   requested.set(id,wanted?asset:'')
   if(wanted&&id==='hyde')loadPark(asset)
   if(wanted&&!loaded.has(asset))loaded.set(asset,model(asset).then(m=>{
    if(id==='shard')m.traverse(o=>{
     if(o instanceof T.Mesh&&!o.material.emissive.getHex()){
      o.material.roughness=.17
      o.material.metalness=.54
      o.material.envMapIntensity=1.13
     }
    })
    else if(!['hyde','james'].includes(id))patina(m,id.startsWith('moored-')?'steel':span?'pier':id==='millennium'?'steel':id==='tate'?'bankside':id==='fortress'?'tudor':'stone')
    m.traverse(item=>{if(item instanceof T.Mesh)item.castShadow=item.receiveShadow=true})
    if(id==='towerbridge'&&world.road)m.traverse(o=>{
     if(!(o instanceof T.Mesh))return
     if(o.material.name==='45414a')roadFinish(o,world.road!,0x0b1c1c21)
     if(o.material.name==='a59584')roadFinish(o,world.road!,0x0d46413c)
    })
    m.userData.reflect=true
    m.name=asset
    m.visible=false
    scene.add(m);return m
   }))
   const mesh=displayed.get(id)
   if(mesh)mesh.visible=d<(span?1580:2300)||id==='shard'
   if(wanted&&mesh?.name!==asset)pending.push(loaded.get(asset)!.then(next=>{
    if(requested.get(id)!==asset)return
    const previous=displayed.get(id)
    if(previous)previous.visible=false
    displayed.set(id,next);next.visible=true
   }))
  }
  return Promise.all(pending)
 }
 for(const [i,y] of [[0,15.21],[1,5.6],[2,15.21],[3,1.73]]){
  const line=world.places.lakes[i]
  const shape=new T.Shape(line.map(([x,z])=>new T.Vector2(x,-z)))
  const lake=new T.Mesh(new T.ShapeGeometry(shape),new T.MeshStandardMaterial({color:0x214445,roughness:.21,metalness:.63}))
  lake.rotation.x=-Math.PI/2;lake.position.y=y;lake.name="ParkLake";scene.add(lake)
 }
 let spin=0
 const last=new T.Vector3(Infinity,0,Infinity)
 // A west-facing start leaves the instanced capsules outside both
 // frusta. Compile them with other deferred objects before turning east.
 async function parkLights(){
  // Park GLBs use double-sided emissive glass. Warm a representative
  // piece of the actual lamp geometry, even if it is currently behind us.
  const park=await (loaded.get('hyde')??loadPark('hyde-horizon'))
  const samples:T.Mesh[]=[]
  park?.traverse(o=>{
   if(!samples.length&&o instanceof T.Mesh&&o.material.name==='!ffebad')samples.push(o)
  })
  return samples
 }
 return {stream,parkLights,wheelSamples:[centre,support],update(dt:number,p:T.Vector3,expand:boolean){
  if(expand&&p.distanceTo(last)>60){last.copy(p);void stream(p)}
  centre.visible=support.visible=centre.position.distanceTo(p)<2500
  if(!centre.visible)return
  spin+=dt*Math.PI/900
  rim.rotation.x=spin
  movePods(spin)
 }}
}
