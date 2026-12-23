import * as T from 'three/webgpu'
import {finish} from './finish'

let ambient:T.DataTexture|undefined
// Long paired fluorescent strips, a line of dark window reveals and the
// lighter station wall opposite. Keep their linear radiance in the probes,
// even when the light itself is outside the field of view.
function stripProbe(){
 const w=512,h=256,data=new Uint16Array(w*h*4)
 for(let j=0;j<h;j++){
  const phi=((j+.5)/h-.5)*Math.PI,alt=Math.sin(phi)
  for(let i=0;i<w;i++){
   const theta=((i+.5)/w-.5)*Math.PI*2,x=Math.cos(phi)*Math.cos(theta),z=Math.cos(phi)*Math.sin(theta)
   const a=x/Math.max(.001,alt),b=z/Math.max(.001,alt)
   let v=.09
   if(alt>.05){
    v=Math.abs(a)<1.05?.36:.13
    const gap=Math.abs(b-Math.round(b/2.4)*2.4)
    if(Math.abs(Math.abs(a)-.64)<.089&&gap<1.105)v=10
    if(Math.abs(Math.abs(a)-2.65)<.17&&gap<1.05)v=5
    if(Math.abs(a)<.11&&Math.sin(b*18)>0)v=.23
   }
   const edge=Math.abs(x)
   if(Math.abs(alt)<edge*.52){
    const post=Math.abs(z/x*3%1)
    v=post<.087?.58:x>0?.17:.047
    if(alt>.36*edge)v=x>0?1.1:.25
   }
   const k=(i+j*w)*4
   data[k]=T.DataUtils.toHalfFloat(v*(x>0?1.03:.87))
   data[k+1]=T.DataUtils.toHalfFloat(v)
   data[k+2]=T.DataUtils.toHalfFloat(v*(x>0?.91:1.16))
   data[k+3]=15360
  }
 }
 const map=new T.DataTexture(data,w,h,T.RGBAFormat,T.HalfFloatType)
 map.mapping=T.EquirectangularReflectionMapping
 map.colorSpace=T.LinearSRGBColorSpace;map.needsUpdate=true
 return map
}
export function railLight(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(71,1,.035,165)
 scene.background=new T.Color(0x080915)
 scene.environment=ambient??=stripProbe()
 scene.environmentIntensity=.72
 scene.add(new T.HemisphereLight(0xfffdf6,0x929cab,1.58))
 const key=new T.DirectionalLight(0xfff4e7,.77)
 key.position.set(4,9,2)
 const fill=new T.DirectionalLight(0xd8eaff,.44)
 fill.position.set(-5,3,-3);scene.add(key,fill)
 let draw:ReturnType<typeof finish>|undefined
 function render(r:T.WebGPURenderer){
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  draw??=finish(r,scene,camera)
  draw()
 }
 return {scene,camera,render}
}
