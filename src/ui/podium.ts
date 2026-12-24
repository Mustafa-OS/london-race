import {Vector3,type PerspectiveCamera} from 'three/webgpu'
import type {Racer} from '../move/racer'

// For a three-quarter photograph the nearer end projects wider. Project
// both bumper corners first and centre the silhouette in the space left
// by the results panel. The extra margin includes mirrors and aero.
export function compose(halfWidth:number,halfLength:number,delta:number,distance:number,aspect:number){
 const c=Math.cos(delta),s=Math.sin(delta)
 let left=Infinity,right=-Infinity
 for(const u of [-halfWidth,halfWidth])for(const v of [-halfLength,halfLength]){
  const ratio=(u*c-v*s)/(distance-u*s-v*c)
  left=Math.min(left,ratio);right=Math.max(right,ratio)
 }
 const half=Math.max(aspect*Math.tan(33.5*Math.PI/360),.51,(right-left)/1.066)
 const centre=(left+right)*.5
 return {half,offset:centre-.378*half}
}


// Choose a clear sightline around the stopped car, using the same buildings,
// traffic furniture and bridge walls as the driving camera.
export function resultCamera(camera:PerspectiveCamera,player:Racer){
 const c=player.car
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
  const {half,offset}=compose(player.design.w,player.design.l,yaw-heading,distance,camera.aspect)
  target.copy(position);target.y+=.823
  camera.lookAt(target)
  // An asymmetric frustum composes the car beside the timings without
  // the stretched bodywork of an off-axis wide angle camera.
  camera.fov=2*Math.atan(half/camera.aspect)*180/Math.PI
  camera.filmOffset=camera.getFilmWidth()*offset
  camera.updateProjectionMatrix()
 }
}
