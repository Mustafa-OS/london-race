import * as T from 'three/webgpu'
import {night,day,rain,artificial} from './climate'
import {cubeTexture,normalWorld,reflectVector,cameraPosition,positionWorld,output,vec4,mix,attribute,vec3} from 'three/tsl'
import type {TileWorld} from '../world/tiles'

// A street-scale light probe, shared by paint and glass. The proxy scene
// borrows the loaded street buffers. It has no render-to-texture materials,
// preventing mirror feedback and a separate set of shadow passes.
const target=new T.CubeRenderTarget(256,{type:T.HalfFloatType,generateMipmaps:false,minFilter:T.LinearFilter})
export function lacquer(m:T.MeshPhysicalMaterial,windows:boolean){
 const material=new T.MeshPhysicalNodeMaterial()
 material.copy(m)
 material.name=m.name
 const eye=cameraPosition.sub(positionWorld).normalize()
 const grazing=eye.dot(normalWorld).abs().oneMinus().clamp(0,1).pow(4)
 const ray=cubeTexture(target.texture,reflectVector)
 // Tinted undercoat carries the pigment through the midtones. The thin
 // untinted dielectric layer takes over at grazing angles. Keep downward
 // reflections dark so the car still reads against an overcast sky.
 const edge=grazing.mul(windows?.53:.71).add(windows?.396:.123)
 const undercoat=output.rgb.mul(windows?.79:.92)
 const fresnel=ray.rgb.mul(windows?.709:1.075)
 const tint=mix(undercoat,fresnel,edge)
 material.outputNode=vec4(tint,output.a)
 return material
}

export function localLight(r:T.WebGPURenderer,world:TileWorld,scene:T.Scene){
 const cube=new T.CubeCamera(.245,418,target)
 const room=new T.Scene()
 room.background=scene.background
 room.backgroundNode=scene.backgroundNode
 const simple=new T.MeshBasicNodeMaterial({side:T.DoubleSide})
 const v=attribute('color','vec4')
 const light=v.w.mul(255).round().equal(25)
 simple.colorNode=light.select(v.rgb.mul(3).mul(artificial),v.rgb.mul(.51).mul(day.mul(.65).add(1).sub(night.mul(.865)).sub(rain.mul(.31))))
 const stone=new T.MeshBasicMaterial({vertexColors:true,color:0xaba69f,side:T.DoubleSide})
 const lamp=new T.MeshBasicMaterial({color:new T.Color(5,3.7,2.4)})
 const limit=192
 const lights=new T.InstancedMesh(new T.SphereGeometry(.23,6,4),lamp,limit)
 const poles=new T.InstancedMesh(new T.CylinderGeometry(.06,.125,6.4,6),new T.MeshBasicMaterial({color:0x101421}),limit)
 lights.frustumCulled=poles.frustumCulled=false
 const ground=new T.Mesh(new T.PlaneGeometry(760,760).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x23222c}))
 const matrix=new T.Matrix4()
 const cache=new WeakMap<T.Mesh,T.Mesh>()
 function reflect(item:T.Mesh,mat:T.Material){
  let m=cache.get(item)
  if(!m||item.geometry!==m.geometry){
   m=new T.Mesh(item.geometry,mat);cache.set(item,m)
   m.matrixAutoUpdate=false
  }
  m.matrix.copy(item.matrixWorld)
  m.matrixWorldNeedsUpdate=true
  room.add(m)
 }
 const last=new T.Vector3(Infinity,0,Infinity)
 let lastShape=-1,next=0,skyAt=0
 function rebuild(p:T.Vector3){
  room.clear()
  stone.color.setHex(0xaba69f).multiplyScalar(1-.79*night.value)
  lamp.color.setRGB(5,3.7,2.4).multiplyScalar(artificial.value)
  room.add(ground,lights,poles)
  ground.position.copy(p);ground.position.y-=.02
  for(const obj of world.group.children){
   if(!(obj instanceof T.Mesh)||obj instanceof T.InstancedMesh||!obj.geometry.attributes.color)continue
   if(Math.abs(obj.position.x+125-p.x)>314||Math.abs(obj.position.z+125-p.z)>314)continue
   reflect(obj,simple)
  }
  // Landmark meshes are translated and quantised. Reuse their complete
  // world matrix so a finial and the corresponding reflection coincide.
  for(const root of scene.children){
   if(!root.visible||!root.userData.reflect)continue
   root.traverseVisible(item=>{
    if(!(item instanceof T.Mesh)||!item.geometry.attributes.color||item instanceof T.InstancedMesh)return
    const geo=item.geometry
    if(!geo.boundingSphere)geo.computeBoundingSphere()
    const bounds=geo.boundingSphere.clone().applyMatrix4(item.matrixWorld)
    if(bounds.distanceToPoint(p)<283)reflect(item,stone)
   })
  }
  let n=0
  function put(x:number,y:number,z:number){
   if(n>=limit)return
   lights.setMatrixAt(n,matrix.makeTranslation(x,y,z))
   poles.setMatrixAt(n,matrix.makeTranslation(x,y-3.2,z))
   n++
  }
  for(let x=-152;x<90;x+=19.2)for(const sign of [-1,1])put(x,15.2,-11.8+.019*(x+35)+12*sign)
  for(const [x,z] of world.places.lamps){
   if((x-p.x)**2+(z-p.z)**2<97**2)put(x,p.y+6.42,z)
   if(n===limit)break
  }
  lights.count=poles.count=n
  lights.instanceMatrix.needsUpdate=poles.instanceMatrix.needsUpdate=true
  lastShape=world.terrainVersion
 }
 return (p:T.Vector3)=>{
  const moved=last.distanceToSquared(p)
  if(next===0&&performance.now()<skyAt&&moved<.023&&lastShape===world.terrainVersion&&room.backgroundIntensity===scene.backgroundIntensity)return
  const cut=moved>12**2
  if(!next||cut){
   rebuild(p);last.copy(p);skyAt=performance.now()+580
   cube.position.copy(p);cube.position.y+=1
   room.backgroundIntensity=scene.backgroundIntensity
   if(cut||cube.coordinateSystem!==r.coordinateSystem){
    cube.update(r,room);next=0
    return
   }
   cube.updateMatrixWorld()
  }
  // Refresh one face per frame and keep the view centre common to all six.
  const before=r.getRenderTarget(),face=r.getActiveCubeFace(),level=r.getActiveMipmapLevel()
  try{
   r.setRenderTarget(target,next)
   r.render(room,cube.children[next] as T.Camera)
   next=(next+1)%6
  }finally{r.setRenderTarget(before,face,level)}
 }
}
