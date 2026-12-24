import * as T from 'three/webgpu'
import type {Car} from '../move/car'
import type {Model} from './coachwork'
import {dimensions} from './coachwork'
import {day,night,rain,waterFilm} from './climate'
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
 let seed=31701+Math.round(w*1319+axle*17197)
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
 let time=0,wakeSpeed=0
 return (c:Car,dt:number,enabled:boolean)=>{
  const speed=Math.abs(c.speed),slip=Math.abs(c.slip)
  const smoke=T.MathUtils.smoothstep(slip,.047,.42)*(1-waterFilm.value)
  const wet=waterFilm.value,storm=rain.value
  spray.visible=enabled&&speed>4&&(wet>.07||smoke>.01)
  if(!spray.visible){wakeSpeed=speed;return}
  const step=Math.min(.1,dt)
  time+=step
  // Droplets already airborne keep their momentum when the driver brakes.
  wakeSpeed=T.MathUtils.damp(wakeSpeed,speed,8,step)
  const power=T.MathUtils.smoothstep(speed,4,24),dir=Math.sign(c.speed)
  const braking=T.MathUtils.smoothstep(-dir*c.longitudinal,2,10)
  const wash=T.MathUtils.smoothstep(speed,16,49)
  const wind=Math.cos(c.angle)*(.66+.61*Math.sin(time*1.35))+.48*Math.sin(c.angle)
  const crosswind=wind+T.MathUtils.clamp(c.lateral*.042,-1.16,1.16)
  const shear=Math.sin(c.slip)*dir
  const skylight=.534+.233*day.value-.339*night.value-.084*storm
  const brakeLight=(.115+.545*braking)*(.86+.48*night.value-.69*day.value)
  const boost=c.boost?.intensity??0
  const plume=.78+.29*storm+.21*wash
  for(let i=0;i<count;i++){
   const k=i*5,j=i*4,side=i%2?1:-1,fine=i%8<6
   const lift=(1.07+rand[k]*2.52)*(.55+.45*power)+smoke*.86
   const life=(fine?.17:.27)+rand[k+3]*.154
   const f=(time/life+rand[k+1])%1
   const t=f*life
   const back=t*(speed+(wakeSpeed-speed)*f)*(.392+.292*rand[k+2])
   const z=(axle+.194+back)*dir
   const spread=(.125+rand[k+4])*(1.49+slip+wash*.48)
   const x=side*(w-.138+(rand[k+1]-.5)*.157+t*spread)+back*shear+crosswind*t*f
   const y=.052+t*(lift-t*(fine?4.905:1.52))+f*.041
   const radius=fine?.012+rand[k+4]*.03:.18+f*(.85+.496*smoke+.31*wash)
   const depth=fine?.059+.037*rand[k+4]+.124*wash:.112
   const h=fine?radius*1.36:radius*(.63+.14*rand[k+3])
   const moisture=fine?.84*wet:.094*wet+.142*smoke
   const alpha=Math.min(.95,moisture*(1-f*f)*power*(1+.69*slip)*plume)
   p.setXYZ(j,x-radius,y-h,z)
   p.setXYZ(j+1,x+radius,y-h,z)
   p.setXYZ(j+2,x+radius+.012*side,y+h,z+depth)
   p.setXYZ(j+3,x-radius+.012*side,y+h,z+depth)
   // Only the base of each plume catches brake light or boost spill.
   const light=Math.max(0,1-back*.43)
   const hot=brakeLight*light*(1-boost)
   const cool=boost*light*.66
   const shade=skylight*(fine?1.31:.89)
   const red=shade+hot,green=1.12*shade+cool*.84+hot*.061,blue=1.28*shade+cool
   for(let n=j;n<j+4;n++)color.setXYZW(n,red,green,blue,alpha)
  }
  p.needsUpdate=color.needsUpdate=true
 }
}
