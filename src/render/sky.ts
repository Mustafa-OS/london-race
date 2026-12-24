import * as T from 'three/webgpu'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {depthField} from './puddles'
import {day,night,rain} from './climate'
import {vec3,vec4,texture,normalWorldGeometry,equirectUV,positionWorld,cameraPosition,smoothstep,mix,fog} from 'three/tsl'
import {request} from '../world/tiles'
// West-southwest sun, bearing 256°, elevation 4.3°, mirrored by blender/bake.py.
export async function sunset(scene:T.Scene,r:T.WebGPURenderer){
 const [sky,field]=await Promise.all([new HDRLoader().loadAsync('/art/dusk.hdr'),request('/art/lighting.json')])
 sky.mapping=T.EquirectangularReflectionMapping
 scene.background=scene.environment=sky
 scene.environmentIntensity=.84
 scene.backgroundIntensity=.48
 // The cloud layers are projected onto a high cloud deck so the distant
 // silhouettes compress along the horizon, including on the car's paint.
 const dir=normalWorldGeometry.normalize()
 const raw=texture(sky,equirectUV(dir)).rgb
 const high=smoothstep(.01,.56,dir.y)
 const noon=dir.dot(vec3(-.841,.42,.34)).max(0)
 const bands=depthField()
 const uv=dir.xz.div(dir.y.max(.029).add(.038))
 const fieldA=texture(bands,uv.mul(.096)).r
 const fieldB=texture(bands,uv.mul(.275).add(.37)).r
 const densityCloud=fieldA.mul(.75).add(fieldB.mul(.235)).add(raw.b.sub(raw.g).clamp(0,.23).mul(.24))
 const vapour=smoothstep(.482,.732,densityCloud)
 const white=raw.dot(vec3(.32,.58,.1)).clamp(.115,2)
 const altitude=smoothstep(-.115,.34,dir.y).pow(.48)
 const air=mix(vec3(.83,1.24,1.63),vec3(.053,.34,.965),altitude)
 const cumulus=vec3(1.14,1.29,1.49).mul(fieldB.mul(.73).add(.418))
 const daylight=mix(air,cumulus,vapour.mul(.93)).add(noon.pow(65).mul(.64)).add(noon.pow(1290).mul(54))
 const blue=mix(vec3(.079,.139,.243),vec3(.002,.009,.032),high)
 const cloud=blue.mul(white.mul(.41).add(.68)).add(vec3(.024,.05,.117).mul(vapour))
 const storm=vec3(.36,.455,.616).mul(white.mul(.42).add(.44)).mul(fieldA.mul(.741).add(.6)).mul(high.mul(-.49).add(1))
 const skyLight=mix(mix(mix(raw,daylight,day),cloud,night),storm,rain)
 scene.backgroundNode=vec4(skyLight,1)
 // Cool haze across the river with a warmer scattering lobe toward the sun.
 const ray=positionWorld.sub(cameraPosition)
 const low=smoothstep(14,118,positionWorld.y).oneMinus()
 const lit=ray.normalize().dot(vec3(-.968,.075,.24)).max(0).pow(4)
 const evening=mix(vec3(.234,.245,.327),vec3(.695,.37,.229),lit)
 const tint=mix(mix(mix(evening,vec3(.642,.81,1.03),day),vec3(.017,.036,.074),night),vec3(.085,.125,.186),rain)
 const density=ray.length().mul(low.mul(.00026).add(.00093)).mul(rain.mul(1.03).add(1).sub(day.mul(.17)))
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
 const solar=new T.Vector3(),warm=new T.Color(0xffbd8a),bright=new T.Color(0xfff2d8),moon=new T.Color(0x95baff)
 const blueSky=new T.Color(0xbad5ff),blueNight=new T.Color(0x9abaef),pavement=new T.Color(0xc9a897),blueShade=new T.Color(0x515778)
 const amber=new T.Color(0xffc399),ice=new T.Color(0xa8bce2)
 let refresh=0,last=-1
 r.toneMappingExposure=1.03
 const probe=new T.DirectionalLight(0xffc399,1)
 probe.position.set(0,8,3)
 scene.add(probe)
 return (p:T.Vector3)=>{
  const d=day.value,n=night.value,h=rain.value
  const angle=d*.34+n*.58+h*.13
  sun.color.copy(warm).lerp(bright,d).lerp(moon,Math.min(1,n+h))
  sun.intensity=(2.26+1.28*d-1.98*n)*(1-.83*h)
  hemi.intensity=.94+.217*d-.66*n-.296*h
  hemi.color.copy(blueSky).lerp(blueNight,n)
  hemi.groundColor.copy(pavement).lerp(blueShade,n+h*.35)
  scene.environmentIntensity=.84-.18*d-.721*n-.263*h
  scene.backgroundIntensity=.48+.191*d+.073*h
  r.toneMappingExposure=1.03-.142*d-.063*n
  probe.color.copy(amber).lerp(ice,n)
  probe.intensity=(1-.83*n)*(1-.51*h)
  if(previous.distanceTo(p)>18||performance.now()>refresh||Math.abs(last-angle)>.014){
   last=angle
   previous.copy(p);refresh=performance.now()+1450
   sun.target.position.set(Math.round(p.x/4)*4,20,Math.round(p.z/4)*4)
   sun.position.copy(sun.target.position).addScaledVector(solar.set(-97,7.51+angle*120,24+15*d).normalize(),880)
   sun.shadow.needsUpdate=true
  }
  const sample=field[Math.min(25,Math.max(0,Math.round((p.x+160)/10)))*9+4]
  probe.color.setRGB(...sample.slice(2) as [number,number,number]).lerp(bright,d*.62).lerp(ice,n)
 }
}
