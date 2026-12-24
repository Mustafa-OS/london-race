import * as T from 'three/webgpu'
import {loader} from './westminster'
import type {Design} from '../game/garage'

const cache=new Map<string,Promise<T.Group>>()
function shape(id:string){
 if(!cache.has(id))cache.set(id,loader.loadAsync('/art/field-'+id+'.glb')
  .then(g=>g.scene).catch(e=>{cache.delete(id);throw e}))
 return cache.get(id)!
}

// The road mirror is half resolution, then roughened by the tarmac.
// Render a matching silhouette in that view. Share the paint and brake
// materials with the detailed model, including custom multiplayer paints.
export async function fieldCar(d:Design,body:T.Group,wheels:T.Group[]){
 const proxy=(await shape(d.id)).clone()
 const parts:T.Mesh[]=[]
 const sources=new Map<string,T.Material>()
 function add(item:T.Object3D){
  if(item.userData.effect)return
  if(item instanceof T.Mesh){
   parts.push(item)
   if(item.material.name)sources.set(item.material.name,item.material)
  }
  for(const c of item.children)add(c)
 }
 add(body)
 for(const wheel of wheels)add(wheel)
 const trim=new T.MeshStandardMaterial({vertexColors:true,roughness:.38,metalness:.36,side:T.DoubleSide})
 const reduced:T.Mesh[]=[]
 proxy.traverse(m=>{
  if(!(m instanceof T.Mesh))return
  const material=sources.get(m.name)
  m.material=material??trim
  const g=m.geometry
  if(material&&['Paint','Glass'].includes(m.name)&&!g.attributes.uv){
   const p=g.attributes.position
   const uv=new Float32Array(2*p.count)
   for(let i=0;i<p.count;i++){uv[2*i]=5.4*p.getX(i);uv[2*i+1]=5.4*p.getZ(i)}
   g.setAttribute('uv',new T.BufferAttribute(uv,2))
  }
  m.receiveShadow=true
  if(m.name==='Glass')m.renderOrder=2
  m.layers.set(2)
  reduced.push(m)
 })
 if(!reduced.length||!sources.has('Paint'))throw Error('Missing field body')
 for(const m of parts)m.layers.set(1)
 proxy.name='Field silhouette'
 body.add(proxy)
 let distant=false
 return (metres:number)=>{
  if(distant?metres>22:metres<27)return distant
  distant=!distant
  for(const m of parts)m.visible=!distant
  for(const m of reduced)m.layers.set(distant?0:2)
  return distant
 }
}
