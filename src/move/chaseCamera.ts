import {MathUtils,PerspectiveCamera,Vector3} from 'three/webgpu'
import type {Look} from './freeLook'
import type {Car} from './car'

const dir=new Vector3(),back=new Vector3(),aim=new Vector3()
const states=new WeakMap<PerspectiveCamera,{rear:boolean,yaw:number,view:number,grade:number}>()
// Reveal the grid from above, then settle on the chosen chase view
// before launch. A reduced-motion or fixed bonnet camera never moves.
export function gridReveal(t:number|undefined){
 return t===undefined?0:MathUtils.smootherstep(-t,.38,3)
}
export function chase(camera:PerspectiveCamera,c:Car,dt:number,motion=1,pan=0,rear=false,close=false,view=0,gridTime?:number,mouse?:Look){
 const bike=c.kind==='bike',boat=c.kind==='boat',v=Math.abs(c.speed)
 const mounted=close&&view>=2
 const swivel=mouse?.yaw??0,lift=mouse?.lift??0,orbit=mouse?.blend??0
 const yaw=c.angle+.65*c.slip+(rear?Math.PI:0)+pan*1.38
 let state=states.get(camera)
 if(!state){state={rear,yaw,view,grade:0};states.set(camera,state)}
 const snap=state.view!==view||state.rear!==rear||dt>.5||camera.position.distanceToSquared(c.position)>22**2
 const offset=yaw-state.yaw
 state.yaw=snap?yaw:state.yaw+Math.atan2(Math.sin(offset),Math.cos(offset))*(1-Math.exp(-dt*(pan?9:16)))
 state.view=view
 state.rear=rear
 const front=c.position
 const sx=Math.sin(c.angle),sz=Math.cos(c.angle)
 if(close&&typeof c.world.surface==='function'){
  const h=c.world.surface(front.x-sx*4,front.z-sz*4,front.y,true).y
  const gap=h-front.y
  const slope=Math.abs(gap)<.62?gap/4:0
  state.grade=snap?slope:MathUtils.damp(state.grade,slope,mounted?14:8,dt)
 }
 if(mounted){
  const low=view===3
  const a=c.angle+(rear?Math.PI:0)+pan*1.13+swivel
  dir.set(-Math.sin(a),0,-Math.cos(a))
  const forward=low||rear?2.68:.635+2.045*MathUtils.smoothstep(Math.abs(Math.sin(swivel*.5)),0,.32)
  camera.position.copy(c.position).addScaledVector(dir,forward)
  camera.position.y+=(low?.636:1.185)+state.grade*forward
  aim.copy(camera.position).addScaledVector(dir,28)
  aim.y+=state.grade*24*(rear?-1:1)-(low?.84:2.15)-lift*14
  camera.lookAt(aim)
  const fov=(low?64:60)+motion*c.boost.intensity*5+motion*MathUtils.smoothstep(v,2,30)*7
  if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
  return
 }
 const reveal=motion*gridReveal(gridTime)
 const bearing=state.yaw+.093*reveal+swivel
 dir.set(-Math.sin(bearing),0,-Math.cos(bearing))
 if(v>1)c.vista*=Math.exp(-dt*4)
 const radius=(bike?4.83:boat?8.71:close?view===1?8.13:6.86:8.4)+2.6*c.vista+reveal*3.6+Math.max(0,lift)*3.9
 let distance=radius
 if(!boat)for(let step=1;step<=9;step++){
  const d=radius*step/9
  if(c.world.solid(c.position.x-dir.x*d,c.position.z-dir.z*d,.55)){
   distance=Math.max(.65,d-.99);break
  }
 }
 const tight=1-distance/radius
 back.copy(c.position).addScaledVector(dir,-distance)
 // Predict enough of the follow filter's lag to frame both fast and slow
 // riders similarly. Never predict into a wall or across a camera cut.
 const rate=tight>0?32:bike?13:10+orbit*44
 if(!snap&&tight===0)back.addScaledVector(c.velocity,.82/rate)
 back.y+=(bike?2.11:boat?3.21:close?view===1?3.09:1.945:2.91)+tight*3.63+v*.005-state.grade*distance*.72+reveal*4.18+lift*(lift<0?6.6:10.3)
 camera.position.lerp(back,snap||gridTime!==undefined?1:1-Math.exp(-dt*rate))
 if(!boat&&c.world.solid(camera.position.x,camera.position.z,.12)){
  camera.position.copy(c.position).addScaledVector(dir,-distance)
  camera.position.y=back.y
 }
 const look=(bike?5.1:boat?9:close?9.7:9.6)*(1-.72*orbit)
 const lead=v*.071*(1-Math.abs(c.steer)*.74)*(1-orbit)
 aim.copy(c.position).addScaledVector(dir,(look+lead)*(1-tight)**2)
 aim.y+=(bike?1.02:boat?1.53:close?view===1?.41:.18:1.356)+state.grade*look*.65-tight*.59+c.vista*5*(1-tight)-reveal*1.42+.45*orbit-1.6*Math.max(0,lift)
 camera.lookAt(aim)
 const age=(performance.now()-c.impact.time)/1000
 if(motion&&age<.45){
  const kick=c.impact.strength*Math.exp(-age*9)
  camera.rotateX(.038*kick*Math.sin(age*44))
  camera.rotateZ(.054*kick*c.impact.side*Math.cos(age*29))
 }
 const speedFov=motion*MathUtils.smoothstep(v,1,bike?13:30)*(bike?5.3:close?6.1:8.9)
 const portrait=close&&camera.aspect>0?MathUtils.clamp((1.03-camera.aspect)*49,0,31):0
 const fov=(close?view===1?51:44.8:54)+14*c.vista+speedFov+motion*c.boost.intensity*5.3+portrait
 if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
}
