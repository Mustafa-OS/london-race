import * as T from 'three/webgpu'
import type {Foot} from './onFoot'

export function orbit(camera:T.PerspectiveCamera,enabled:()=>boolean){
 const canvas=document.querySelector<HTMLCanvasElement>('#game')!
 const aim=new T.Vector3(),offset=new T.Vector3()
 let yaw=0,pitch=.216,length=4.18,arm=4.18,y=0,lift=0
 let drag:number|undefined
 canvas.addEventListener('pointerdown',e=>{
  if(!enabled()||e.button!==0)return
  drag=e.pointerId
  canvas.setPointerCapture(e.pointerId)
 })
 canvas.addEventListener('lostpointercapture',()=>{drag=undefined})
 canvas.addEventListener('pointermove',e=>{
  if(drag!==e.pointerId||!enabled())return
  yaw-=e.movementX*.0046
  pitch=T.MathUtils.clamp(pitch+e.movementY*.0037,-.28,1.03)
 })
 canvas.addEventListener('wheel',e=>{
  if(!enabled())return
  e.preventDefault()
  length=T.MathUtils.clamp(length+e.deltaY*.0034,1.84,6.35)
 },{passive:false})
 return {
  start(p:T.Vector3,angle:number){yaw=angle;y=p.y;arm=length;pitch=.216;lift=0},
  rotate(side:number){yaw-=side*.039;return yaw},
  update(foot:Foot,dt:number){
   const {feet:p,space}=foot
   const blend=(rate:number)=>1-Math.exp(-rate*dt)
   y+=(p.y-y)*blend(foot.grounded?19:7)
   const x=Math.sin(yaw),z=Math.cos(yaw)
   aim.set(p.x,y+1.373,p.z)
   // A car can stop close behind an open door. Try a higher boom
   // above the bonnet before resorting to a first-person view.
   function sweep(elevation:number){
    offset.set(x*Math.cos(elevation),Math.sin(elevation),z*Math.cos(elevation))
    for(let d=.22;d<length+.15;d+=.151){
     const a=p.x+offset.x*d,b=p.z+offset.z*d,h=aim.y+offset.y*d
     if(space.blocked(a,h-.128,b,.153,.29)||h<(space.floor(a,b,p.y)??-Infinity)+.242)return Math.max(.16,d-.185)
    }
    return length
   }
   // Use the same reference angle each time. Lowering the camera
   // while still obstructed made it bounce between successive tests.
   let clear=sweep(pitch),wanted=0
   if(clear<1.68){
    for(let step=1;pitch+step*.171<=1.325;step++){
     const d=sweep(pitch+step*.171)
     if(d>clear+.12){clear=d;wanted=step*.171}
     if(clear>=length-.11)break
    }
   }
   lift=wanted>=lift?wanted:lift+(wanted-lift)*blend(3.8)
   if(lift-wanted>.001){
    clear=sweep(pitch+lift)
   }else{
    lift=wanted
    const a=pitch+lift
    offset.set(x*Math.cos(a),Math.sin(a),z*Math.cos(a))
   }
   arm=Math.min(clear,arm+(clear-arm)*blend(7))
   camera.position.copy(aim).addScaledVector(offset,arm)
   if(arm<.78)camera.position.y+=Math.max(0,1-arm/.78)*.32
   aim.copy(camera.position).sub(offset)
   camera.lookAt(aim)
   if(camera.fov!==59){camera.fov=59;camera.updateProjectionMatrix()}
   return arm>.55
  }
 }
}
