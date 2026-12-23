import * as T from 'three/webgpu'
import type {Foot} from './onFoot'

export function orbit(camera:T.PerspectiveCamera,enabled:()=>boolean){
 const canvas=document.querySelector<HTMLCanvasElement>('#game')!
 const aim=new T.Vector3(),offset=new T.Vector3()
 let yaw=0,pitch=.216,length=4.18,arm=4.18,y=0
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
  start(p:T.Vector3,angle:number){yaw=angle;y=p.y;arm=length;pitch=.216},
  rotate(side:number){yaw-=side*.039;return yaw},
  update(foot:Foot,dt:number){
   const {feet:p,space}=foot
   const blend=(rate:number)=>1-Math.exp(-rate*dt)
   y+=(p.y-y)*blend(foot.grounded?19:7)
   const x=Math.sin(yaw),z=Math.cos(yaw)
   aim.set(p.x,y+1.373,p.z)
   offset.set(x*Math.cos(pitch),Math.sin(pitch),z*Math.cos(pitch))
   // Sweep out from eye level, never easing through the near corner.
   let clear=length
   for(let d=.22;d<length+.15;d+=.151){
    const a=p.x+offset.x*d,b=p.z+offset.z*d,h=aim.y+offset.y*d
    if(space.blocked(a,h-.128,b,.153,.29)||h<(space.floor(a,b,p.y)??-Infinity)+.242){
     clear=Math.max(.16,d-.185);break
    }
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
