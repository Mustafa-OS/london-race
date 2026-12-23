import {MathUtils,PerspectiveCamera,Vector3} from 'three/webgpu'
import type {Car} from './car'

const dir=new Vector3(),back=new Vector3(),aim=new Vector3()
const states=new WeakMap<PerspectiveCamera,{rear:boolean,yaw:number}>()
export function chase(camera:PerspectiveCamera,c:Car,dt:number,motion=1,pan=0,rear=false,close=false){
 const bike=c.kind==='bike',boat=c.kind==='boat',v=Math.abs(c.speed)
 const yaw=c.angle+.65*c.slip+(rear?Math.PI:0)+pan*1.38
 let state=states.get(camera)
 if(!state){state={rear,yaw};states.set(camera,state)}
 const snap=state.rear!==rear||dt>.5||camera.position.distanceToSquared(c.position)>22**2
 const offset=yaw-state.yaw
 state.yaw=snap?yaw:state.yaw+Math.atan2(Math.sin(offset),Math.cos(offset))*(1-Math.exp(-dt*(pan?9:16)))
 state.rear=rear
 dir.set(-Math.sin(state.yaw),0,-Math.cos(state.yaw))
 if(v>1)c.vista*=Math.exp(-dt*4)
 const radius=(bike?4.83:boat?8.71:close?6.86:8.4)+2.6*c.vista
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
 const rate=tight>0?32:bike?13:10
 if(!snap&&tight===0)back.addScaledVector(c.velocity,.82/rate)
 back.y+=(bike?2.11:boat?3.21:close?1.945:2.91)+tight*3.63+v*.005
 camera.position.lerp(back,snap?1:1-Math.exp(-dt*rate))
 if(!boat&&c.world.solid(camera.position.x,camera.position.z,.12)){
  camera.position.copy(c.position).addScaledVector(dir,-distance)
  camera.position.y=back.y
 }
 const look=bike?5.1:boat?9:close?9.7:9.6
 const lead=v*.071*(1-Math.abs(c.steer)*.74)
 aim.copy(c.position).addScaledVector(dir,(look+lead)*(1-tight)**2)
 aim.y+=(bike?1.02:boat?1.53:close?.18:1.356)-tight*.59+c.vista*5*(1-tight)
 camera.lookAt(aim)
 const speedFov=motion*MathUtils.smoothstep(v,1,bike?13:30)*(bike?5.3:close?6.1:8.9)
 const fov=(close?44.8:54)+14*c.vista+speedFov
 if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
}
