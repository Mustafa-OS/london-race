import {MathUtils} from 'three/webgpu'

// The pointer controls an offset from the moving car. Never write to the
// steering axes or wait for a physics tick to render a drag.
export function freeLook(){
 const pose={yaw:0,lift:0,blend:0}
 let held=false,yaw=0,lift=0
 function reset(){
  held=false;yaw=lift=pose.yaw=pose.lift=pose.blend=0
 }
 function update(dt:number){
  const amount=1-Math.exp(-Math.max(0,Math.min(dt,.1))*(held?42:10))
  const delta=yaw-pose.yaw
  pose.yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*amount
  pose.lift+=(lift-pose.lift)*amount
  pose.blend+=(Number(held)-pose.blend)*amount
  if(!held&&pose.blend<.001)reset()
  return pose
 }
 return {pose,update,reset,
  press(){held=true;yaw=pose.yaw;lift=pose.lift},
  drag(dx:number,dy:number,width:number,height:number){
   if(!held)return
   yaw-=dx*Math.PI*2/Math.max(360,width)
   lift=MathUtils.clamp(lift-dy*1.95/Math.max(270,height),-.13,1)
  },
  release(){held=false;yaw=lift=0}
 }
}
export type Look=ReturnType<typeof freeLook>['pose']

export function mouseLook(canvas:HTMLCanvasElement,active:()=>boolean){
 const control=freeLook()
 let pointer=-1,x=0,y=0,width=0,height=0
 function release(){
  const id=pointer
  pointer=-1
  control.release()
  if(id!==-1&&canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)
  canvas.style.cursor=''
 }
 canvas.addEventListener('pointerdown',e=>{
  if(!active()||e.pointerType!=='mouse'||pointer!==-1||e.button!==0&&e.button!==2)return
  pointer=e.pointerId;x=e.clientX;y=e.clientY
  width=canvas.clientWidth;height=canvas.clientHeight
  canvas.setPointerCapture(pointer)
  canvas.style.cursor='grabbing'
  control.press();e.preventDefault()
 })
 canvas.addEventListener('pointermove',e=>{
  if(pointer!==e.pointerId)return
  if(!active()||!(e.buttons&3)){release();return}
  control.drag(e.clientX-x,e.clientY-y,width,height)
  x=e.clientX;y=e.clientY
 })
 for(const type of ['pointerup','pointercancel','lostpointercapture'] as const){
  canvas.addEventListener(type,e=>{if(pointer===e.pointerId)release()})
 }
 canvas.addEventListener('contextmenu',e=>{if(active())e.preventDefault()})
 window.addEventListener('blur',release)
 return {pose:control.pose,reset(){if(pointer!==-1)release();control.reset()},update:control.update}
}
