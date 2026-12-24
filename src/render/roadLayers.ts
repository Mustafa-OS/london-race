import * as T from 'three/webgpu'
import {day} from './climate'
import {attribute,texture,uv,vec3} from 'three/tsl'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {parkedBike} from '../move/bike'
import {fit} from './cyclist'
import {RoadMesh,type Point} from './roadMesh'
import {dimensions} from './coachwork'
import {vanSize} from './panelVan'
import {trafficWindows,windowUV} from './trafficWindows'
import type {TrafficBody} from '../world/lanes'

const limit=66 // Includes the bridge bus during a full city stream.
const white=new T.Color(1,1,1)
export const size={
 ...dimensions,van:vanSize,bus:{w:1.253,l:5.78,r:.49,axle:3.48},
 bike:{w:.3,l:.924,r:.344,axle:.586}
}

// Update each dynamic buffer once per frame. Instance positions are world
// coordinates and change continuously, so a cached bounding sphere is invalid.
export class RoadLayers{
 private meshes:T.InstancedMesh[]=[]
 constructor(private parent:T.Group,private reflection=false){}
 add(name:string,g:T.BufferGeometry,m:T.Material,n=1,far=false){
  const batch=new T.InstancedMesh(g,m,n*limit)
  batch.name=this.reflection?'Reflected '+name:name
  if(this.reflection)batch.layers.set(2)
  else if(far||name==='Traffic contact'||name==='Traffic spill')batch.layers.set(1)
  batch.frustumCulled=false
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const finish=g.getAttribute('roadFinish') as T.InstancedBufferAttribute|undefined
  if(!finish){
   batch.setColorAt(0,white)
   batch.instanceColor!.setUsage(T.DynamicDrawUsage)
  }
  batch.receiveShadow=!(m instanceof T.MeshBasicMaterial)
  batch.visible=false;batch.count=0
  this.parent.add(batch);this.meshes.push(batch)
  return (matrix:T.Matrix4,color=white,braking=false)=>{
   batch.setMatrixAt(batch.count,matrix)
   if(finish)finish.setXYZW(batch.count,color.r,color.g,color.b,braking?3.76:1.16)
   else batch.setColorAt(batch.count,color)
   batch.count++
  }
 }
 clear(){
  for(const m of this.meshes)m.count=0
 }
 flush(){
  for(const m of this.meshes){
   m.visible=m.count>0
   if(m.visible){
    m.instanceMatrix.needsUpdate=true
    const tint=m.instanceColor??m.geometry.attributes.roadFinish
    tint.needsUpdate=true
   }
  }
 }
}

function flatten(root:T.Object3D,append:(m:T.MeshStandardMaterial,g:T.BufferGeometry,transform:T.Matrix4)=>void){
 root.updateWorldMatrix(true,true)
 const inv=new T.Matrix4().copy(root.matrixWorld).invert(),local=new T.Matrix4()
 root.traverse(o=>{
  if(o instanceof T.Mesh&&o.material instanceof T.MeshStandardMaterial)
   append(o.material,o.geometry,local.multiplyMatrices(inv,o.matrixWorld))
 })
}

const hard=new T.MeshStandardMaterial({vertexColors:true,metalness:.29,roughness:.36,side:T.DoubleSide})

// One instance attribute packs RGB paint and brake intensity. The finish
// selector is constant within a triangle, so headlights, tail lamps and
// dark tyres remain independent of the paint without extra draws.
const distant=new T.MeshStandardNodeMaterial({vertexColors:true,side:T.DoubleSide,envMapIntensity:1.23})
// Interpolation may turn a constant 1.0 into 0.99999994. Round the tags
// before testing them so distant paint and lamps cannot sparkle.
const part=attribute('roadPart','float').round(),finish=attribute('roadFinish','vec4')
const paintMask=part.equal(1),windowMask=part.equal(4)
distant.roughnessNode=paintMask.select(.246,windowMask.select(.098,.395))
distant.metalnessNode=paintMask.select(.514,windowMask.select(.19,.16))
distant.emissiveNode=part.equal(2).select(vec3(1,.016,.003).mul(finish.a),
 part.equal(3).select(vec3(2.72,2.293,1.963),vec3(0)))

export function distantBody(layers:RoadLayers,root:T.Object3D,mode:TrafficBody['mode']){
 distant.colorNode??=paintMask.select(finish.rgb,windowMask.select(texture(trafficWindows(),uv()).rgb,vec3(1)))
 const paint=new RoadMesh(),base=new RoadMesh(),rear=new RoadMesh(),front=new RoadMesh(),windows=new RoadMesh()
 const signs:((matrix:T.Matrix4)=>void)[]=[]
 const bus=mode==='bus'
 flatten(root,(m,g,local)=>{
  const key=m.name
  if(key==='BusCabin'||key==='Cabin'||key==='Lettering')return
  if(key==='Tail'||key==='BusTails')rear.add(g,white,local,.031)
  else if(key==='Paint')paint.add(g,white,local,.092)
  else if(key==='Glass'||key==='BusGlass')windows.add(g,white,local,.038)
  else if(key==='Beam'||key==='BusHeadlamps')front.add(g,white,local,.035)
  else if(key==='BusSigns'){
   const offset=local.clone(),matrix=new T.Matrix4()
   const add=layers.add('Distant displays',g,m,1,true)
   signs.push(world=>add(matrix.multiplyMatrices(world,offset)))
  }
  else base.add(g,m.color,local,bus?.127:.096)
 })
 const mesh=mergeGeometries([base,paint,rear,front,windows].map((part,i)=>{
  const g=part.geometry()
  const section=new Float32Array(g.attributes.position.count).fill(i)
  g.setAttribute('uv',part===windows?windowUV(g,bus,size[mode].w):new T.BufferAttribute(new Float32Array(section.length*2),2))
  return g.setAttribute('roadPart',new T.BufferAttribute(section,1))
 }))
 mesh.setAttribute('roadFinish',new T.InstancedBufferAttribute(new Float32Array(4*limit),4).setUsage(T.DynamicDrawUsage))
 const putBody=layers.add('Distant '+mode,mesh,distant,1,true)
 return (matrix:T.Matrix4,paint:T.Color,braking:boolean)=>{
  putBody(matrix,paint,braking)
  for(const stamp of signs)stamp(matrix)
 }
}

// Render each set of four wheels in one draw. A left wheel is the same
// mesh turned through pi after the roll, so both sides spin forward.
export function rollingWheels(layers:RoadLayers,source:T.Object3D,far=false){
 const model=new RoadMesh()
 if(far){
  // Keep a round tyre silhouette and the rotating ventilation holes. A
  // clustered tread still had hundreds of tiny overlapping triangles.
  const r=dimensions.taxi.r
  model.add(new T.CylinderGeometry(r,r,.22,18).rotateZ(-Math.PI/2),0x1e1e25)
  model.add(new T.CircleGeometry(.246,18).rotateY(Math.PI/2).translate(.112,0,0),0xaab1b9)
  model.add(new T.CircleGeometry(.086,10).rotateY(Math.PI/2).translate(.121,0,0),0x56585e)
  for(let i=0;i<7;i++){
   const t=i*Math.PI*2/7
   model.add(new T.CircleGeometry(.044,5).rotateY(Math.PI/2).translate(.12,.171*Math.sin(t),.171*Math.cos(t)),0x303238)
  }
 }else flatten(source,(m,g,local)=>model.add(g,m.color,local))
 const put=layers.add(far?'Distant wheels':'Road wheels',model.geometry(),hard,4,far)
 const wheel=new T.Object3D(),local=new T.Matrix4(),flip=new T.Matrix4().makeRotationY(Math.PI)
 return (v:TrafficBody,world:T.Matrix4,spin:number)=>{
  const {r,w,axle}=size[v.mode]
  if(far)wheel.scale.setScalar(r/dimensions.taxi.r)
  for(let i=0;i<4;i++){
   const s=i%2?1:-1,front=i<2
   wheel.position.set(s*(w-.131),r,(front?-1:1)*axle)
   wheel.rotation.set(spin,front?-v.steer*.48/(1+Math.abs(v.speed)*.108):0,0,'YXZ')
   wheel.updateMatrix()
   local.multiplyMatrices(world,wheel.matrix)
   if(s<0)local.multiply(flip)
   put(local)
  }
 }
}

// A distant cyclist still pedals. Animate two links of each leg around the
// same pedal path as the detailed rider while sharing the bike and upper body.
export function distantCycles(layers:RoadLayers){
 const mesh=new RoadMesh()
 const bike=parkedBike()
 bike.getObjectByName('Crank')?.removeFromParent()
 flatten(bike,(m,g,local)=>mesh.add(g,m.color,local,.016))
 const jacket=0x207178,navy=0x1d2c3c,skin=0xb97956
 function shape(at:Point,scale:Point,col:number,tilt=0){
  mesh.add(new T.SphereGeometry(1,9,6).scale(...scale).rotateX(tilt).translate(...at),col)
 }
 shape([0,1.11,-.088],[.208,.353,.138],jacket,-.38)
 shape([0,1.163,.062],[.164,.246,.107],navy,-.38)
 shape([0,1.492,-.276],[.098,.133,.108],skin)
 shape([0,1.579,-.267],[.125,.103,.151],0xfa9b2c)
 mesh.line([[0,1.317,-.176],[0,1.471,-.238]],.072,skin)
 for(const s of [-1,1]){
  const hand:Point=[s*fit.gripX,fit.gripY,fit.gripZ]
  mesh.line([[s*.142,1.314,-.167],[s*.237,1.108,-.256],hand],.054,jacket)
  shape(hand,[.05,.048,.053],skin)
 }
 mesh.box(0,.722,.818,.111,.028,.01,0xff2309)
 mesh.box(0,.865,-.903,.069,.065,.031,0xfffce5)
 const put=layers.add('Distant riders',mesh.geometry(),hard,1,true)
 const legs=layers.add('Pedalling',new T.CylinderGeometry(.93,1,1,7),
  new T.MeshStandardMaterial({color:navy}),6,true)
 const up=new T.Vector3(0,1,0),limb=new T.Object3D(),dir=new T.Vector3(),matrix=new T.Matrix4()
 function link(a:T.Vector3,b:T.Vector3,r:number,world:T.Matrix4){
  dir.subVectors(b,a)
  limb.scale.set(r,dir.length()+r*.54,r)
  limb.position.copy(a).lerp(b,.5)
  limb.quaternion.setFromUnitVectors(up,dir.normalize())
  limb.updateMatrix()
  legs(matrix.multiplyMatrices(world,limb.matrix))
 }
 const hip=new T.Vector3(),foot=new T.Vector3(),knee=new T.Vector3(),toe=new T.Vector3()
 return (world:T.Matrix4,phase:number)=>{
  put(world)
  for(const s of [-1,1]){
   hip.set(.098*s,.91,.01)
   foot.set(fit.pedalX*s,fit.crankY+.078-s*fit.throw*Math.cos(phase),.076+s*fit.throw*Math.sin(phase))
   const y=hip.y-foot.y,z=hip.z-foot.z
   const bend=Math.sqrt(Math.max(0,.405**2/(y*y+z*z)-.25))
   knee.copy(hip).lerp(foot,.5);knee.z-=bend*y;knee.y+=bend*z
   link(hip,knee,.073,world);link(knee,foot,.053,world)
   toe.copy(foot);toe.z-=.148;toe.y-=.038
   link(foot,toe,.058,world)
  }
 }
}

// The city's directional shadow atlas is updated intermittently. Moving
// objects use a continuous contact patch rather than leaving frozen shadows
// on the street between refreshes. Light spill shares a second, additive draw.
function spot(contact:boolean){
 const n=64,pixels=new Uint8Array(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=(x+.5)/32-1,v=(y+.5)/32-1
  const d=contact?1.38*Math.hypot(u*u,v*v):Math.hypot(u,v)
  const f=contact?1-T.MathUtils.smoothstep(d,.16,1):Math.max(0,1-d)**2.8
  pixels.set([255,255,255,Math.round(255*f)],4*(n*y+x))
 }
 const map=new T.DataTexture(pixels,n,n)
 map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true
 return map
}
export function roadContact(layers:RoadLayers){
 const patch=new T.PlaneGeometry().rotateX(-Math.PI/2)
 const shadow=layers.add('Traffic contact',patch,new T.MeshBasicMaterial({
  color:0x0b0915,transparent:true,opacity:.83,map:spot(true),depthWrite:false
 }),5)
 const penumbra=new T.MeshBasicMaterial({color:0x0b1427,transparent:true,depthWrite:false,map:spot(true)})
 const cast=layers.add('Traffic silhouette',patch,penumbra,2,true)
 const light=layers.add('Traffic spill',patch,new T.MeshBasicMaterial({
  transparent:true,blending:T.AdditiveBlending,map:spot(false),depthWrite:false
 }),4)
 const plane=new T.Matrix4()
 const head=new T.Color(.136,.115,.088),bright=new T.Color(.505,.017,.007),tail=new T.Color(.188,.008,.004)
 function at(world:T.Matrix4,x:number,z:number,w:number,l:number){
  plane.makeScale(w,1,l).setPosition(x,.033,z)
  return plane.premultiply(world)
 }
 return (v:TrafficBody,world:T.Matrix4,d2:number)=>{
  const {w,l,axle}=size[v.mode],bus=v.mode==='bus',bike=v.mode==='bike'
  shadow(at(world,0,0,w*3.53,l*3.24))
  if(day.value>.12&&d2<99**2){
   const e=world.elements,depth=bus?4:bike?1.44:v.mode==='taxi'?1.83:1.45
   const x=depth*2*(e[0]-.402*e[2]),z=depth*2*(e[8]-.402*e[10])
   penumbra.opacity=.486*day.value
   for(const f of [.36,.81])cast(at(world,x*f,z*f,w*3.08+Math.abs(x)*.61,l*2.96+Math.abs(z)*.56))
  }
  if(d2>99**2||bike)return
  for(const s of [-1,1]){
   if(d2<26**2)for(let i=0;i<2;i++)shadow(at(world,s*(w-.133),i?axle:-axle,.751,1.1))
   light(at(world,s*w*.649,-l-1.661,bus?3.84:3.18,8.933),head)
   light(at(world,s*w*.677,l+.521,1.617,4.62),v.braking?bright:tail)
  }
 }
}
