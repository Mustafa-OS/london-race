import * as T from 'three/webgpu'
import type {Mode} from '../move/options'

// Club bays retain their finish when driven and when returned somewhere else.
// Brightness varies by paint only. Glass, chrome, wheels and plates stay neutral.
const finishes=[0xfffdf7,0xa4b6ee,0x9f7c76,0xc8ae94,0x8b9198,0xb1e2da]
export function finishFor(id:string){
 if(!id.includes('@'))return 0xffffff
 let h=5381
 for(let i=0;i<id.length;i++)h=Math.imul(h,33)^id.charCodeAt(i)
 return finishes[(h>>>0)%finishes.length]
}

export function tint(root:T.Object3D,id:string){
 const filter=new T.Color(finishFor(id))
 root.traverse(o=>{
  if(!(o instanceof T.Mesh)||o.material.name!=='Paint')return
  const m=o.material as T.MeshStandardMaterial
  m.userData.base??=m.color.toArray()
  m.color.fromArray(m.userData.base).multiply(filter)
 })
}

export function vacant(vehicle:T.Object3D){
 const fixed=(src:T.Object3D):T.Object3D=>{
  const copy=src.clone(false)
  if(src.name==='Sprung body'||src.name==='Launch'||src.name==='Suspension'||src===vehicle){
   copy.rotation.set(0,0,0)
   copy.position.setScalar(0)
  }else if(src.name.startsWith('Axle')){
   copy.rotation.set(0,0,0)
   copy.position.y=src.userData.radius??src.position.y
  }else if(src.name==='Steering rim'||src.name==='Wheel')copy.rotation.z=0
  else if(src.name.endsWith(' motor')||src.name==='Steering')copy.rotation.y=0
  else if(src.name==='Rear wheel'||src.name==='Front wheel')copy.position.y=.344
  if(copy instanceof T.Mesh){
   const m=copy.material as T.MeshStandardMaterial
   if(['Paint','Tail','Beam','Amber'].includes(m.name)){
    const parked=m.clone()
    parked.emissiveIntensity=0
    copy.material=parked
   }
  }
  for(const child of src.children){
   if(child.name!=='Rider'&&!child.userData.effect)copy.add(fixed(child))
  }
  return copy
 }
 const root=fixed(vehicle)
 root.visible=true
 return root
}

export function bays(scene:T.Scene){
 const pool=new Map<Mode,T.Object3D[]>()
 function reset(){
  for(const group of pool.values())for(const o of group)o.visible=false
 }
 function show(mode:Mode,id:string,model:T.Group,d2:number,at:T.Object3D){
  const radius=mode==='boat'?55:mode==='bike'?10:27
  if(d2>radius**2)return false
  let group=pool.get(mode)
  if(!group){group=[];pool.set(mode,group)}
  let slot=group.find(o=>!o.visible)
  if(!slot){
   if(group.length>=(mode==='bike'?5:3))return false
   slot=vacant(model)
   slot.name='Parked '+mode
   group.push(slot)
   scene.add(slot)
  }
  slot.visible=true
  slot.position.copy(at.position);slot.quaternion.copy(at.quaternion)
  if(slot.userData.bay!==id){
   tint(slot,id)
   slot.userData.bay=id
  }
  return true
 }
 return {reset,show}
}
