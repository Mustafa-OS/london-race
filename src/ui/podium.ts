import {Vector3,type PerspectiveCamera} from 'three/webgpu'
import type {Car} from '../move/car'

// Choose a clear sightline around the stopped car, using the same buildings,
// traffic furniture and bridge walls as the driving camera.
export function resultCamera(camera:PerspectiveCamera,c:Car){
 const position=new Vector3(Infinity,0,0)
 let yaw=0,heading=0,seconds=0
 const target=new Vector3()
 function clear(a:number){
  for(let i=0;i<13;i++){
   const x=c.position.x+Math.sin(a)*(2.25+i*.5)
   const z=c.position.z+Math.cos(a)*(2.25+i*.5)
   if(c.world.solid(x,z,.65)||c.blocked?.(x,c.position.y+.6,z,.76,1.32))return false
  }
  return true
 }
 return (dt:number,motion:boolean)=>{
  if(!position.equals(c.position)||heading!==c.angle){
   position.copy(c.position);heading=c.angle;seconds=0
   const offsets=[.692,-.692,.384,-.384,2.61,-2.61,.19,-.19,Math.PI]
   yaw=heading+(offsets.find(k=>clear(heading+k))??0)
   if(!clear(yaw))yaw=heading
  }
  if(motion)seconds+=Math.min(.066,dt)
  const approach=1-Math.exp(-.45*seconds)
  const distance=7.77+.54*(1-approach)
  camera.position.set(Math.sin(yaw)*distance,1.43-.46*approach,Math.cos(yaw)*distance).add(position)
  const fov=Math.max(33.5,2*Math.atan(.51/camera.aspect)*180/Math.PI)
  target.copy(position);target.y+=.823
  camera.lookAt(target)
  // An asymmetric frustum composes the car beside the timings without
  // the stretched bodywork of an off-axis wide angle camera.
  camera.fov=fov
  camera.filmOffset=-camera.getFilmWidth()*Math.tan(fov*Math.PI/360)*camera.aspect*.416
  camera.updateProjectionMatrix()
 }
}
