import * as T from 'three/webgpu'
import type {Car} from '../move/car'
import type {Model} from './coachwork'
import {dimensions} from './coachwork'
import {waterFilm} from './climate'
import {radial} from './post'

// One draw for airborne water. Fine droplets are ballistic. The larger,
// translucent portion is slower mist that spreads as the plume disperses.
export function tyreSpray(platform:T.Group,name:Model,d=dimensions[name]){
 const {w,axle}=d
 const count=296
 const g=new T.BufferGeometry()
 const p=new T.BufferAttribute(new Float32Array(12*count),3).setUsage(T.DynamicDrawUsage)
 const color=new T.BufferAttribute(new Float32Array(16*count),4).setUsage(T.DynamicDrawUsage)
 const uv=new Float32Array(8*count),indices:number[]=[]
 const rand=new Float32Array(count*5)
 let seed=31701
 for(let i=0;i<rand.length;i++)rand[i]=((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 for(let i=0;i<count;i++){
  const j=i*4
  indices.push(j,j+1,j+2,j+2,j+3,j)
  uv.set([0,0,1,0,1,1,0,1],i*8)
 }
 g.setAttribute('position',p);g.setAttribute('color',color)
 g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(indices)
 const m=new T.MeshBasicMaterial({map:radial(),vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide})
 m.forceSinglePass=true
 const spray=new T.Mesh(g,m)
 spray.userData.effect=true;spray.name='Tyre spray';spray.visible=spray.frustumCulled=false
 platform.add(spray)
 let time=0
 return (c:Car,dt:number,enabled:boolean)=>{
  const speed=Math.abs(c.speed),slip=Math.abs(c.slip)
  const smoke=T.MathUtils.smoothstep(slip,.047,.42)*(1-waterFilm.value)
  const wet=waterFilm.value
  spray.visible=enabled&&speed>4&&(wet>.07||smoke>.01)
  m.opacity=1
  if(!spray.visible)return
  time+=Math.min(.1,dt)
  const power=T.MathUtils.smoothstep(speed,4,24),dir=Math.sign(c.speed)
  for(let i=0;i<count;i++){
   const k=i*5,j=i*4,side=i%2?1:-1,fine=i%8<6
   const lift=(.91+rand[k]*2.14)*(.61+.39*power)+smoke*.86
   const f=(time/(.186+rand[k+3]*.149)+rand[k+1])%1
   const t=f*(.186+rand[k+3]*.149)
   const z=(axle+.186+t*speed*(.393+.265*rand[k+2]))*dir
   const spread=(.137+rand[k+4])*(1.54+slip)
   const x=side*(w-.138+(rand[k+1]-.5)*.157+t*spread)+(z-axle)*Math.sin(c.slip)
   const y=.044+t*(lift-t*4.905)+f*.047
   const radius=fine?.011+rand[k+4]*.033:.218+f*(.723+.496*smoke)
   const depth=fine?.074+.067*rand[k+4]:.112
   const h=fine?radius:radius*.66
   const alpha=Math.max(0,Math.min(.95,(fine?.85*wet:.081*wet+.124*smoke)*(1-f*f)*power*(1+.69*slip)))
   p.setXYZ(j,x-radius,y-h,z)
   p.setXYZ(j+1,x+radius,y-h,z)
   p.setXYZ(j+2,x+radius+.012*side,y+h,z+depth)
   p.setXYZ(j+3,x-radius+.012*side,y+h,z+depth)
   for(let n=j;n<j+4;n++)color.setXYZW(n,.697,.764,.871,alpha)
  }
  p.needsUpdate=color.needsUpdate=true
 }
}
