import {PerspectiveCamera,Vector3} from 'three/webgpu'
import type {Car} from './car'
const dir=new Vector3(),back=new Vector3(),aim=new Vector3()
export function chase(camera:PerspectiveCamera,c:Car,dt:number,motion=1){
 dir.set(-Math.sin(c.angle),0,-Math.cos(c.angle))
 if(Math.abs(c.speed)>1)c.vista*=Math.exp(-dt*4)
 const radius=8.4+2.6*c.vista
 let distance=radius
 if(c.kind!=='boat')for(let step=1;step<=7;step++){
  const d=radius*step/7
  if(c.world.solid(c.position.x-dir.x*d,c.position.z-dir.z*d,.55)){
   distance=Math.max(.65,d-1.2);break
  }
 }
 const tight=1-distance/radius
 back.copy(c.position).addScaledVector(dir,-distance)
 back.y+=3.15+tight*3.5
 camera.position.lerp(back,1-Math.exp(-dt*(tight>0?32:10)))
 if(tight>0&&c.world.solid(camera.position.x,camera.position.z,.1))camera.position.copy(back)
 aim.copy(c.position).addScaledVector(dir,12*(1-tight)**2)
 aim.y+=1.85-tight+c.vista*5*(1-tight)
 camera.lookAt(aim)
 const fov=54+14*c.vista+motion*Math.abs(c.speed)*.36
 if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
}
