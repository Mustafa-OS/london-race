import {posts} from '../world/breakaways'
import {artificial} from './climate'
import {attribute,cameraProjectionMatrix,cameraViewMatrix,positionGeometry,vec4} from 'three/tsl'
import {splitBanks} from './sections'
import {avenues} from './avenues'
import * as T from 'three/webgpu'
import {deck,type TileWorld} from '../world/tiles'
import {patina} from './patina'
import {loader} from './westminster'
export function radial(){
 const c=document.createElement('canvas');c.width=c.height=128
 const ctx=c.getContext('2d')!,a=ctx.createRadialGradient(64,64,0,64,64,64)
 for(const [s,v] of [[0,1],[.16,.54],[.37,.18],[.72,.042],[1,0]])a.addColorStop(s,'rgba(255,255,255,'+v+')')
 ctx.fillStyle=a;ctx.fillRect(0,0,128,128)
 return new T.CanvasTexture(c)
}
export async function surroundings(scene:T.Scene,w:TileWorld){
 const {scene:banks}=await loader.loadAsync('/art/banks.glb')
 scene.add(patina(splitBanks(banks,4,3),'pier'))
 // Transform the lamp centres in each view, including planar mirrors,
 // then expand the halo in camera space. One draw for all 28 lamps.
 const glow=new T.MeshBasicNodeMaterial({map:radial(),color:0xffb459,transparent:true,depthWrite:false,opacity:.62,blending:T.AdditiveBlending})
 const halos=new T.InstancedBufferGeometry()
 halos.copy(new T.PlaneGeometry(5,4) as unknown as T.InstancedBufferGeometry)
 const bulbs:number[]=[]
 const eye=cameraViewMatrix.mul(vec4(attribute('bulb','vec3'),1))
 glow.opacityNode=artificial.mul(.62)
 glow.vertexNode=cameraProjectionMatrix.mul(eye.add(vec4(positionGeometry,0)))
 const lamps=posts.filter(p=>p.kind==='bridgeLamp')
 for(const {x,z} of lamps)bulbs.push(x,deck(x)+5.12,z)
 halos.setAttribute('bulb',new T.InstancedBufferAttribute(new Float32Array(bulbs),3))
 halos.instanceCount=bulbs.length/3
 halos.boundingSphere=new T.Sphere(new T.Vector3(-35,14,-11.8),133)
 const haze=new T.Mesh(halos,glow)
 haze.name='Bridge lamp halos'
 scene.add(haze)
 const floor=new T.Mesh(new T.PlaneGeometry(15000,15000),new T.MeshLambertMaterial({color:0x524f46}))
 floor.rotation.x=-Math.PI/2;floor.position.y=-1.1;scene.add(floor)
 const streets=avenues(scene,w)
 let revision=0
 return {...streets,update(p:T.Vector3,dt:number){
  if(revision!==w.damage.revision){
   revision=w.damage.revision
   const attr=halos.getAttribute('bulb')
   let i=0
   for(const {x,z,kind} of lamps)if(!w.damage.get(kind,x,z))attr.setXYZ(i++,x,deck(x)+5.12,z)
   attr.needsUpdate=true
   halos.instanceCount=i
  }
  return streets.update(p,dt)
 }}
}
