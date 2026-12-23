import {PerspectiveCamera,Vector3} from 'three/webgpu'
import type {Car} from './car'
const dir=new Vector3(),back=new Vector3(),aim=new Vector3()
export function chase(camera:PerspectiveCamera,c:Car,dt:number,motion=1){
 dir.set(-Math.sin(c.angle),0,-Math.cos(c.angle))
 back.copy(c.position).addScaledVector(dir,-7.6)
 back.y+=3.15
 camera.position.lerp(back,1-Math.exp(-dt*10))
 aim.copy(c.position).addScaledVector(dir,12)
 aim.y+=2.6
 camera.lookAt(aim)
 const fov=54+motion*Math.abs(c.speed)*.36
 if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
}
