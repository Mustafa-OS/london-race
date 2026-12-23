import * as T from 'three/webgpu'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {request} from '../world/tiles'
// West-southwest sun, bearing 256°, elevation 4.3°, mirrored by blender/bake.py.
export async function sunset(scene:T.Scene,r:T.WebGPURenderer){
 const [sky,field]=await Promise.all([new HDRLoader().loadAsync('/art/dusk.hdr'),request('/art/lighting.json')])
 sky.mapping=T.EquirectangularReflectionMapping
 scene.background=scene.environment=sky
 scene.environmentIntensity=.67
 scene.backgroundIntensity=.62
 scene.fog=new T.FogExp2(0xb88c91,.00092)
 const sun=new T.DirectionalLight(0xffb374,2.6)
 sun.position.set(-97,7.51,24)
 const hemi=new T.HemisphereLight(0xc3d6ff,0xd69d8e,.85)
 scene.add(sun,hemi)
 r.toneMappingExposure=1.03
 const probe=new T.DirectionalLight(0xffc399,1)
 probe.position.set(0,8,3)
 scene.add(probe)
 return (p:T.Vector3)=>{
  const sample=field[Math.min(25,Math.max(0,Math.round((p.x+160)/10)))*9+4]
  probe.color.setRGB(...sample.slice(2) as [number,number,number])
 }
}
