import * as T from 'three/webgpu'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {depthField} from './puddles'
import {day,night,rain,mist} from './climate'
import {vec2,vec3,vec4,time,texture,normalWorldGeometry,equirectUV,positionWorld,cameraPosition,smoothstep,mix,fog} from 'three/tsl'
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
 // Wind shear separates the scud from the higher layer. Sample the same
 // fields in the skybox, street probes and planar reflections.
 const drift=time.mul(vec2(.00108,-.00054))
 const layer=uv.mul(.096).add(drift)
 const fieldA=texture(bands,layer).r
 const fieldB=texture(bands,uv.mul(.275).add(.37).add(drift.mul(3.67))).r
 const filament=texture(bands,uv.mul(vec2(.454,.716)).add(drift.mul(5.33))).r
 const densityCloud=fieldA.mul(.715).add(fieldB.mul(.241)).add(filament.mul(.077))
 const vapour=smoothstep(.474,.739,densityCloud)
 const shade=texture(bands,layer.add(vec2(.036,-.014))).r
 const rim=fieldA.sub(shade).mul(1.29).add(.5).clamp(0,1)
 const litEdge=smoothstep(.394,.578,densityCloud).mul(vapour.oneMinus()).mul(rim)
 const hazeSun=noon.pow(17).mul(.84).add(.17)
 const white=raw.dot(vec3(.32,.58,.1)).clamp(.115,2)
 const altitude=smoothstep(-.115,.34,dir.y).pow(.48)
 const air=mix(vec3(.83,1.24,1.63),vec3(.053,.34,.965),altitude)
 const cumulus=mix(vec3(.53,.679,.912),vec3(1.39,1.52,1.66),rim.mul(.53).add(fieldB.mul(.47)))
 const silver=vec3(1.4,1.27,1.16).mul(litEdge).mul(hazeSun)
 const daylight=mix(air,cumulus,vapour).add(silver).add(noon.pow(75).mul(.66)).add(noon.pow(1760).mul(51).mul(vapour.mul(-.87).add(1)))
 const blue=mix(vec3(.069,.149,.253),vec3(.001,.006,.026),high)
 const lunar=dir.dot(vec3(.874,.251,.416).normalize()).clamp(0,1)
 const lunarDisc=smoothstep(.999914,.999947,lunar).mul(3.46).add(lunar.pow(165).mul(.279)).add(lunar.pow(24).mul(.108))
 const cloud=blue.mul(white.mul(.41).add(.68)).add(vec3(.024,.047,.095).mul(vapour))
   .add(vec3(.68,.826,1).mul(lunarDisc).mul(vapour.mul(-.91).add(1)))
 // A low deck races below the high clouds. Keep a band of cooler light
 // under it and light the ragged trailing edge toward the sun.
 const scud=texture(bands,uv.mul(vec2(.19,.136)).add(drift.mul(10.4))).r
 const squall=smoothstep(.36,.75,scud.mul(.67).add(filament.mul(.33)))
 const storm=vec3(.315,.438,.612).mul(white.mul(.29).add(.679)).mul(high.mul(-.48).add(1))
   .mul(squall.mul(-.49).add(1.13)).add(vec3(.43,.465,.54).mul(litEdge).mul(noon.pow(5)))
   .add(vec3(.38,.395,.44).mul(noon.pow(8)).mul(squall.oneMinus()))
 const afterglow=dir.dot(vec3(-.968,.075,.24).normalize()).max(0)
 const amberEdge=vec3(1,.472,.225).mul(afterglow.pow(12)).mul(litEdge).mul(.81)
 const dusk=raw.mul(vapour.mul(-.158).add(1.023)).add(amberEdge)
 const skyLight=mix(mix(mix(dusk,daylight,day),cloud,night),storm,rain)
 const bank=vec3(.629,.72,.798).add(vec3(.42,.294,.178).mul(noon.pow(4)))
 scene.backgroundNode=vec4(mix(skyLight,bank,mist.mul(high.mul(-.54).add(1))),1)
 // Cool haze across the river with a warmer scattering lobe toward the sun.
 const ray=positionWorld.sub(cameraPosition)
 const low=smoothstep(14,118,positionWorld.y).oneMinus()
 const lit=ray.normalize().dot(vec3(-.968,.075,.24)).max(0).pow(4)
 const evening=mix(vec3(.234,.245,.327),vec3(.695,.37,.229),lit)
 const tint=mix(mix(mix(evening,vec3(.642,.81,1.03),day),vec3(.026,.049,.09),night),vec3(.113,.164,.239),rain)
 const density=ray.length().mul(low.mul(.00026).add(.00093)).mul(rain.mul(1.03).add(1).sub(day.mul(.17)))
 // Let rooflines emerge above the river fog, with a clear foreground
 // for opponent silhouettes, braking cues and route markers.
 const depth=ray.length().sub(26).max(0)
 const river=depth.mul(mist).mul(low.mul(.00284).add(.00128))
 const scattering=mix(tint,vec3(.462,.535,.608).add(vec3(.314,.211,.126).mul(lit)),mist)
 scene.fogNode=fog(scattering,density.add(river).pow(2).negate().exp().oneMinus())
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
  const d=day.value,n=night.value,h=rain.value,f=mist.value
  const angle=d*.34+n*.58+h*.13
  sun.color.copy(warm).lerp(bright,d).lerp(moon,Math.min(1,n+h))
  sun.intensity=(2.26+1.28*d-1.98*n)*(1-.83*h)*(1-.67*f)
  hemi.intensity=.94+.217*d-.589*n-.252*h+.19*f
  hemi.color.copy(blueSky).lerp(blueNight,n)
  hemi.groundColor.copy(pavement).lerp(blueShade,n+h*.35)
  scene.environmentIntensity=.84-.18*d-.689*n-.237*h+.08*f
  scene.backgroundIntensity=.48+.191*d+.073*h
  r.toneMappingExposure=1.03-.142*d-.063*n
  probe.color.copy(amber).lerp(ice,n)
  probe.intensity=(1-.78*n)*(1-.51*h)*(1-.54*f)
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
