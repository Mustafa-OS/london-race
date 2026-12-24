import * as T from 'three/webgpu'
import {positionWorld,texture,vec2,vec3,vec4,uniform,time,cameraPosition,mix} from 'three/tsl'
import type {TileWorld} from '../world/tiles'
import {rain} from './climate'
import {mirror} from './materials'
export function water(scene:T.Scene,normal:T.Texture,w:TileWorld){
 const m=mirror(scene,1.2)
 // Keep a view-projection matrix alongside the last reflected frame.
 // Project world-space water into that frame even as the chase camera
 // moves. Ripples continue at display rate, including on stationary views.
 const basis=uniform(new T.Matrix4()),last=new T.Vector3(),rotation=new T.Quaternion()
 const base=m.reflector,render=base.updateBefore.bind(base)
 let timeOfCapture=-Infinity,level=0,focal=0
 base.updateBefore=frame=>{
  const c=frame.camera
  if(!c||!c.layers.isEnabled(1))return render(frame)
  const now=performance.now(),focus=c.projectionMatrix.elements[5]
  const since=now-timeOfCapture
  const fast=last.distanceToSquared(c.position)>.81||Math.abs(rotation.dot(c.quaternion))<.99991
  if(base.hasOutput&&!base.forceUpdate&&level===m.target.position.y&&!fast&&
     Math.abs(focal-focus)<.04&&since<(base.resolutionScale>.8?22:44))return
  const result=render(frame)
  if(result!==false&&base.hasOutput){
   basis.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
   timeOfCapture=now;level=m.target.position.y;focal=focus;last.copy(c.position);rotation.copy(c.quaternion)
  }
  return result
 }
 const clip=basis.mul(vec4(positionWorld,1))
 const reflectedUV=clip.xy.div(clip.w.max(.01)).mul(-.5).add(.5)
 const p=positionWorld.xz
 const a=texture(normal,p.mul(vec2(.043,.088)).add(time.mul(vec2(.006,.017)))).rg.sub(.5)
 const b=texture(normal,p.yx.mul(vec2(.084,.13)).add(time.mul(vec2(-.018,.012)))).gr.sub(.5)
 // Keep the small ripples at the water line, with a coherent swell
 // underneath. A full strength asphalt normal gave distant reflections
 // the appearance of static, most noticeably around dark moored hulls.
 const swell=texture(normal,p.mul(vec2(.009,.027)).add(time.mul(vec2(-.004,.007)))).gr.sub(.5)
 const ripple=a.mul(.421).add(b.mul(.216)).add(swell.mul(.64)).mul(rain.mul(.51).add(.92))
 const view=cameraPosition.sub(positionWorld).normalize()
 const fresnel=view.y.abs().oneMinus().pow(3).mul(.48).add(.28)
 m.uvNode=reflectedUV.add(ripple.mul(vec2(.069,.411))).clamp(.001,.999)
 const material=new T.MeshBasicNodeMaterial()
 material.colorNode=mix(vec3(.035,.064,.055).add(ripple.y.mul(.12)),m.rgb.mul(vec3(.83,.89,.86)),fresnel)
 const river=scene.getObjectByName('Thames') as T.Mesh
 const distant=river.material
 let x=Infinity,z=Infinity
 for(const obj of scene.children)if(obj.name==='ParkLake')(obj as T.Mesh).material=material
 const lakes=scene.children.filter((obj):obj is T.Mesh=>obj.name==='ParkLake'&&obj instanceof T.Mesh)
 return (p:T.Vector3)=>{
  if(Math.hypot(p.x-x,p.z-z)<12)return
  x=p.x;z=p.z
  // The entire Thames is a single mesh, often inside the frustum even
  // kilometres inland. Use a local plane only where a bank can be seen.
  const nearby=w.places.river.some(bank=>bank.some(([u,v])=>(x-u)**2+(z-v)**2<580**2))
  river.material=nearby?material:distant
  let y=w.index.water,nearest=nearby?0:410**2
  for(const [i,outline] of w.places.lakes.entries()){
   if(!lakes[i])continue
   for(const [u,v] of outline){
    const dist=(x-u)**2+(z-v)**2
    if(dist<nearest){nearest=dist;y=lakes[i].position.y}
   }
  }
  for(const lake of lakes)lake.material=lake.position.y===y?material:distant
  m.target.position.y=y
 }
}
