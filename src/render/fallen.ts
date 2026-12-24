import * as T from 'three/webgpu'
import {deck} from '../world/tiles'
import type {Fall,Breakaways} from '../world/breakaways'

const axis=new T.Vector3(),tilt=new T.Matrix4(),base=new T.Vector3(),out=new T.Matrix4()
// Tip around the foot in the direction of the strike. The base slides on
// release, bounces once on landing, then settles clear of the car.
export function fallMatrix(rest:T.Matrix4,hit:Fall,now:number){
 const age=Math.max(0,now-hit.start),pole=hit.kind==='lamp'||hit.kind==='bridgeLamp'
 const radius=pole?.21:hit.kind==='bin'||hit.kind==='postbox'?.28:
  ['bench','planter','cafe'].includes(hit.kind)?.46:.09
 const force=Math.min(1,hit.speed/25)
 const duration=(pole?.84:.53)-.26*force
 const t=Math.min(1,age/duration)
 const bounce=Math.min(1,Math.max(0,(age-duration)/.32))
 const lift=Math.sin(Math.PI*bounce)*(1-bounce)
 const angle=t*(.68+t*.32)*Math.PI/2-.28*lift
 const distance=(1-Math.exp(-age*3.4))*(.34+force*(pole?1.55:3.8))
 axis.set(hit.dz,0,-hit.dx)
 tilt.makeRotationAxis(axis,angle)
 base.setFromMatrixPosition(rest)
 base.x+=distance*hit.dx
 base.z+=distance*hit.dz
 // Bridge ironwork is exported relative to the road below the raised pavement.
 const plinth=hit.kind==='bridgeLamp'?.22:hit.kind==='bridgePin'?.045:0
 if(plinth)base.y+=deck(base.x)-deck(hit.x)
 base.y+=plinth*(1-Math.cos(angle))+Math.sin(angle)*radius+.13*lift+force*.36*4*t*(1-t)
 const scale=1-T.MathUtils.smoothstep(age,4.5,5.1)
 // Small nonzero scale keeps inverse normal matrices well-defined.
 if(scale<1)tilt.scale(axis.setScalar(Math.max(.0001,scale)))
 if(!scale)base.y-=20
 return out.multiplyMatrices(tilt,rest).setPosition(base)
}

// Record only affected instances. A streamed batch can be rebuilt any
// number of times during a fall without restarting the motion.
export class FallingInstances{
 private moving:{mesh:T.InstancedMesh,i:number,hit:Fall,rest:T.Matrix4}[]=[]
 private revision=0
 changed(damage?:Breakaways){return this.revision!==(damage?.revision??0)}
 rebuild(damage?:Breakaways){
  this.moving.length=0
  this.revision=damage?.revision??0
 }
 attach(mesh:T.InstancedMesh,i:number,hit:Fall,rest:T.Matrix4){
  this.moving.push({mesh,i,hit,rest:rest.clone()})
 }
 animate(damage?:Breakaways){
  if(!damage)return
  for(let n=this.moving.length-1;n>=0;n--){
   const {mesh,i,hit,rest}=this.moving[n],age=damage.time-hit.start
   mesh.setMatrixAt(i,fallMatrix(rest,hit,damage.time))
   mesh.instanceMatrix.needsUpdate=true
   if(age>=5.1)this.moving.splice(n,1)
  }
 }
}
