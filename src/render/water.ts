import * as T from 'three/webgpu'
import {positionWorld,texture,screenUV,vec2,vec3,time,cameraPosition,mix} from 'three/tsl'
import {mirror} from './materials'
export function water(scene:T.Scene,normal:T.Texture){
 const m=mirror(scene,1.2)
 const p=positionWorld.xz
 const a=texture(normal,p.mul(vec2(.043,.088)).add(time.mul(vec2(.006,.017)))).rg.sub(.5)
 const b=texture(normal,p.yx.mul(vec2(.084,.13)).add(time.mul(vec2(-.018,.012)))).gr.sub(.5)
 const ripple=a.add(b.mul(.64))
 const view=cameraPosition.sub(positionWorld).normalize()
 const fresnel=view.y.abs().oneMinus().pow(3).mul(.48).add(.28)
 m.uvNode=screenUV.flipX().add(ripple.mul(vec2(.086,.49)))
 const material=new T.MeshBasicNodeMaterial()
 material.colorNode=mix(vec3(.035,.064,.055).add(ripple.y.mul(.12)),m.rgb.mul(vec3(.83,.89,.86)),fresnel)
 const river=scene.getObjectByName('Thames') as T.Mesh
 river.material=material
 for(const obj of scene.children)if(obj.name==='ParkLake')(obj as T.Mesh).material=material
 return (p:T.Vector3)=>{m.target.position.y=p.x< -2390?15.21:p.x< -1580?5.6:p.x< -600?1.73:1.2}
}
