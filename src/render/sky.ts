import * as T from 'three/webgpu'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {vec3,positionWorld,cameraPosition,smoothstep,mix,fog} from 'three/tsl'
import {request} from '../world/tiles'
// West-southwest sun, bearing 256°, elevation 4.3°, mirrored by blender/bake.py.
export async function sunset(scene:T.Scene,r:T.WebGPURenderer){
 const [sky,field]=await Promise.all([new HDRLoader().loadAsync('/art/dusk.hdr'),request('/art/lighting.json')])
 sky.mapping=T.EquirectangularReflectionMapping
 scene.background=scene.environment=sky
 scene.environmentIntensity=.84
 scene.backgroundIntensity=.48
 // Cool haze across the river with a warmer scattering lobe toward the sun.
 const ray=positionWorld.sub(cameraPosition)
 const low=smoothstep(14,118,positionWorld.y).oneMinus()
 const lit=ray.normalize().dot(vec3(-.968,.075,.24)).max(0).pow(4)
 const tint=mix(vec3(.234,.245,.327),vec3(.695,.37,.229),lit)
 const density=ray.length().mul(low.mul(.00026).add(.00093))
 scene.fogNode=fog(tint,density.pow(2).negate().exp().oneMinus())
 const sun=new T.DirectionalLight(0xffbd8a,2.26)
 sun.position.set(-97,7.51,24)
 const hemi=new T.HemisphereLight(0xbad5ff,0xc9a897,.94)
 scene.add(sun,hemi,sun.target)
 r.shadowMap.enabled=true
 sun.castShadow=true
 sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-210,right:210,top:120,bottom:-100,near:1,far:1450})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.bias=-.00024
 sun.shadow.normalBias=.23
 sun.shadow.autoUpdate=false
 const previous=new T.Vector3(Infinity,0,Infinity)
 let refresh=0
 r.toneMappingExposure=1.03
 const probe=new T.DirectionalLight(0xffc399,1)
 probe.position.set(0,8,3)
 scene.add(probe)
 return (p:T.Vector3)=>{
  if(previous.distanceTo(p)>18||performance.now()>refresh){
   previous.copy(p);refresh=performance.now()+1450
   sun.target.position.set(Math.round(p.x/4)*4,20,Math.round(p.z/4)*4)
   sun.position.copy(sun.target.position).addScaledVector(new T.Vector3(-97,7.51,24),9)
   sun.shadow.needsUpdate=true
  }
  const sample=field[Math.min(25,Math.max(0,Math.round((p.x+160)/10)))*9+4]
  probe.color.setRGB(...sample.slice(2) as [number,number,number])
 }
}
