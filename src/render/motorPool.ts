import * as T from 'three/webgpu'
import {attribute} from 'three/tsl'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {bike} from '../move/bike'
import type {Car} from '../move/car'
import type {Player} from '../move/drive'
import type {TrafficBody} from '../world/lanes'
import {motorist} from './motorist'
import {panelVan} from './panelVan'
import {RoadLayers,distantBody,distantCycles,rollingWheels,roadContact,size} from './roadLayers'

type Mode=TrafficBody['mode']
type Motor=Exclude<Mode,'bus'|'bike'>
const models:Motor[]=['taxi','hatch','sport','electric','van']
const paintwork={
 hatch:[0x15669a,0xd5d0c1,0xc63c28,0x2a4c4b,0x5b5967,0x95213d,0x2c3241],
 sport:[0xdf4014,0xf1ba41,0x26344d,0x9e1820,0x125451,0x6b757b],
 electric:[0xabbfc2,0xc2bdb9,0x29323a,0x2f4d6e,0x862b33,0xe2e1df,0x45595b],
 taxi:[0x191a23,0x1d2129,0x20232d,0x15161d],
 van:[0xf3eee0,0xf8f4e9,0x406254,0x583943],
 bus:[0xffffff],bike:[0xffffff]
}
const range:Record<Mode,number>={bike:24,hatch:32,sport:32,electric:32,taxi:32,van:43,bus:72}

// Distinct registrations are atlas rows, not a canvas texture per arrival.
function numberPlates(){
 const c=document.createElement('canvas')
 c.width=1024;c.height=4096
 const g=c.getContext('2d')!
 g.font='900 91px Arial';g.textAlign='center';g.textBaseline='middle'
 for(let i=0;i<32;i++)for(let j=0;j<2;j++){
  const x=j*512,y=i*128
  g.fillStyle=j?'#eebb3b':'#f0eddf';g.fillRect(x,y,512,128)
  g.strokeStyle='#19222c';g.lineWidth=8;g.strokeRect(x,y,512,128)
  g.fillStyle='#19222c'
  g.fillText('LR  '+(12+i*7%71)+'  '+String.fromCharCode(65+i*7%26,65+i*3%25),x+256,y+68,448)
 }
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const m=new T.MeshStandardMaterial({map,roughness:.32,metalness:.075})
 return (body:T.Group,van:boolean)=>{
  const plate=new T.BufferGeometry(),p:number[]=[],indices:number[]=[]
  for(const sign of [-1,1]){
   let x=0,y=0,z=0
   if(van){x=sign<0?0:.357;y=sign<0?.591:.781;z=sign<0?-2.674:2.649}
   else{
    const mount=body.children.find(o=>o instanceof T.Mesh&&o.geometry instanceof T.PlaneGeometry&&Math.sign(o.position.z)===sign)
    if(!mount)continue
    ;({x,y,z}=mount.position)
    mount.removeFromParent()
   }
   const i=p.length/3
   for(const h of [-1,1])for(const w of [-1,1])p.push(x+w*sign*.251,y+h*.0595,z)
   indices.push(i,i+1,i+2,i+2,i+1,i+3)
  }
  const uv=new T.BufferAttribute(new Float32Array(16),2)
  plate.setAttribute('position',new T.Float32BufferAttribute(p,3))
  plate.setAttribute('uv',uv);plate.setIndex(indices);plate.computeVertexNormals()
  const stamps=new T.Mesh(plate,m)
  stamps.name='Registration'
  body.add(stamps)
  return (seed:number)=>{
   const v=1-((seed%32)+1)/32
   for(let j=0;j<8;j++)uv.setXY(j,(j>=4?.5:0)+(j%2?.498:.002),v+(j%4>1?.0309:.0003))
   uv.needsUpdate=true
  }
 }
}

type Detail={
 root:T.Group
 draw:(v:TrafficBody,track:Track,dt:number)=>void
 owner?:number
 used?:boolean
}
type Track={
 spin:number
 phase:number
 serial:number
 seed:number
 paint:T.Color
 mode:Mode
}

// All city drivers share a rig with the player. Give each slot only a
// private colour buffer and keep the source cloth, facial UVs and skinning.
function wardrobe(root:T.Object3D){
 const cloth=[0xa84130,0x375180,0x4d7460,0xae7739,0x7e384d,0x39434b,0x614e76,0x38545b]
 const shell=[0xdf4232,0x56abd1,0xf0c434,0xe7e6dc]
 const luggage=[0x526342,0xbc6833,0x395474,0x885563]
 const tone=[0xe9d4c9,0xfff7e6,0xb78f82,0xffe5d2,0xe4b8a8]
 const rgb=new T.Color()
 const edits:((seed:number)=>void)[]=[]
 function garment(name:string,layers:[number,number[],number][]){
  const mesh=root.getObjectByName(name) as T.Mesh|undefined
  if(!mesh)return
  const src=mesh.geometry
  const g=new T.BufferGeometry()
  for(const [key,a] of Object.entries(src.attributes))g.setAttribute(key,a)
  g.setIndex(src.index)
  const original=src.getAttribute('color'),color=original.clone()
  g.setAttribute('color',color)
  mesh.geometry=g
  const swatches=layers.map(([hex,palette,gain])=>({target:new T.Color(hex),palette,gain,items:[] as number[]}))
  for(let i=0;i<color.count;i++){
   rgb.fromBufferAttribute(original,i)
   for(const {target,items} of swatches){
    if(Math.abs(rgb.r-target.r)+Math.abs(rgb.g-target.g)+Math.abs(rgb.b-target.b)<.009){
     items.push(i);break
    }
   }
  }
  edits.push(seed=>{
   for(const {palette,gain,items} of swatches){
    rgb.setHex(palette[seed%palette.length]).multiplyScalar(Math.abs(gain))
    for(const i of items){
     if(gain<0)color.setXYZ(i,original.getX(i)*rgb.r,original.getY(i)*rgb.g,original.getZ(i)*rgb.b)
     else color.setXYZ(i,rgb.r,rgb.g,rgb.b)
    }
   }
   color.needsUpdate=true
  })
 }
 const shaded=(hex:number)=>new T.Color(hex).multiplyScalar(.8).getHex()
 garment('Person',[[0x2b6873,cloth,1],[0x173d48,cloth,.37],[shaded(0x2b6873),cloth,.8],
  [shaded(0x173d48),cloth,.296],[0xffffff,tone,-1],[0xc7865f,tone,-1]])
 garment('Helmet',[[0xf69834,shell,1]])
 garment('Daypack',[[0xbc6330,luggage,1],[0xe88b41,luggage,1.42],[0xb4572a,luggage,.86]])
 return (seed:number)=>{for(const dye of edits)dye(seed)}
}

// The cabin, trim, plated metal, indicators and headlights use the same
// packed vertex layout. Keep their physically distinct finishes in one draw.
const fixed=new T.MeshStandardNodeMaterial({vertexColors:true,side:T.DoubleSide,envMapIntensity:1.19})
const finish=attribute('finish','vec2')
fixed.roughnessNode=finish.x
fixed.metalnessNode=finish.y
fixed.emissiveNode=attribute('glow','vec3')
function trafficShell(source:T.Group){
 const result=new T.Group(),shell=source.getObjectByName('Shell')!
 const body=shell.clone(false),parts:T.BufferGeometry[]=[]
 for(const o of source.children){
  if(o===shell||o.name==='Rider'||o.name==='Steering rim'||o.userData.effect)continue
  result.add(o.clone())
 }
 for(const o of shell.children){
  if(!(o instanceof T.Mesh))continue
  const m=o.material as T.MeshStandardMaterial
  if(['Glass','Paint','Tail'].includes(m.name)){body.add(o.clone());continue}
  const g=new T.BufferGeometry()
  const {position,normal,color}=o.geometry.attributes
  g.setAttribute('position',position);g.setAttribute('normal',normal);g.setAttribute('color',color)
  g.setIndex(o.geometry.index)
  const finish=new Float32Array(position.count*2),glow=new Float32Array(position.count*3)
  const light=m.emissive.clone().multiplyScalar(m.emissiveIntensity)
  for(let i=0;i<position.count;i++){
   finish[2*i]=m.roughness;finish[2*i+1]=m.metalness
   light.toArray(glow,i*3)
  }
  g.setAttribute('finish',new T.BufferAttribute(finish,2))
  g.setAttribute('glow',new T.BufferAttribute(glow,3))
  parts.push(g)
 }
 const detail=new T.Mesh(mergeGeometries(parts),fixed)
 detail.name='Cabin and fittings';detail.receiveShadow=true
 body.add(detail);result.add(body)
 return result
}

// Only the moving assemblies and mutable finishes are private. The source
// geometry, glazing, cabin, chrome and clear-coat maps remain shared.
async function automobile(source:T.Group,mode:Motor,plates:ReturnType<typeof numberPlates>):Promise<Detail>{
 const root=new T.Group(),body=new T.Group(),van=mode==='van'
 root.add(body)
 for(const child of source.children){
  if(child.name==='Rider'||child.name==='Steering rim'||child.userData.effect)continue
  body.add(child.clone())
 }
 const finish:T.MeshStandardMaterial[]=[],brake:T.MeshStandardMaterial[]=[]
 let ink:T.MeshStandardMaterial|undefined
 body.traverse(o=>{
  if(!(o instanceof T.Mesh))return
  o.castShadow=false
  const m=o.material as T.MeshStandardMaterial
  if(m.name==='Paint')finish.push(o.material=m.clone())
  if(m.name==='Tail')brake.push(o.material=m.clone())
  if(m.name==='Lettering'){
   ink=o.material=m.clone()
   ink.map=m.map!.clone()
  }
 })
 const cab=new T.Group()
 if(van)cab.position.set(.092,.231,-.834)
 body.add(cab)
 const register=plates(body,van)
 const driver=motorist(cab,mode==='van'?'taxi':mode)
 await driver.ready()
 const person=cab.getObjectByName('Person') as T.SkinnedMesh
 person.castShadow=false
 const dress=wardrobe(cab)
 let last:number|undefined
 return {root,draw(v,t,dt){
  const changed=last!==v.id
  if(changed){
   for(const p of finish)p.color.copy(t.paint)
   if(ink){
    ink.map!.offset.y=t.seed%2?0:.5
    ink.color.setHex(t.paint.r>.55?0x234a47:0xfff2cd)
   }
   register(t.seed);dress(t.seed);last=v.id
  }
  for(const p of brake)p.emissiveIntensity=v.braking?3.76:1.16
  const weight=Math.min(1,Math.abs(v.speed)/6)
  const blend=dt===0||changed?1:1-Math.exp(-dt*11)
  body.rotation.x+=((v.braking?-.013:0)*weight-body.rotation.x)*blend
  body.rotation.z+=(v.steer*weight*.027-body.rotation.z)*blend
  driver.turn(v.steer,v.speed)
 }}
}

function doubleDecker(source:T.Group):Detail{
 const root=new T.Group()
 // The original bridge bus has its own light and shadow planes. Traffic
 // projects these in the shared road batches, independent of the title pose.
 for(const child of source.children){
  if(child instanceof T.Mesh&&child.material instanceof T.MeshBasicMaterial)continue
  root.add(child.clone())
 }
 const tail:T.MeshStandardMaterial[]=[]
 root.traverse(o=>{
  o.castShadow=false
  if(o instanceof T.Mesh&&o.material.name==='BusTails')tail.push(o.material=o.material.clone())
 })
 const wheels=['BusFrontAxle','BusRearAxle'].map(k=>root.getObjectByName(k)!)
 return {root,draw(v,t){
  for(const axle of wheels)axle.rotation.x=t.spin
  for(const lamp of tail)lamp.emissiveIntensity=v.braking?3.713:1.055
 }}
}

async function bicycle():Promise<Detail>{
 const mount=new T.Group(),cycle=bike()
 mount.add(cycle.root)
 await cycle.ready()
 const dress=wardrobe(cycle.root)
 let last:number|undefined
 return {root:mount,draw(v,t,dt){
  if(last!==v.id){
   last=v.id
   dress(t.seed)
  }
  // bike.update only consumes the speed and steering input.
  cycle.update(v as unknown as Car,dt,v.braking)
 }}
}

function pause(){
 return new Promise<void>(done=>{
  if(typeof requestIdleCallback==='function')requestIdleCallback(()=>done(),{timeout:38})
  else setTimeout(done,0)
 })
}

export function motorPool(scene:T.Scene,player:Pick<Player,'rigs'>,bus:T.Group,camera?:T.Camera,useReflections=false){
 const group=new T.Group()
 group.name='Road users'
 const layers=new RoadLayers(group)
 // The puddle pass only needs an exterior, glass, tyres and lights.
 // Share one draw per model there instead of resubmitting every cabin,
 // wheel, registration, hand, crank and steering wheel twice more.
 const reflection=new RoadLayers(group,true)
 const reflected=new Map<Mode,ReturnType<typeof distantBody>>()
 let reflectedWheels:ReturnType<typeof rollingWheels>,reflectedCycles:ReturnType<typeof distantCycles>
 const detail=new Map<Mode,Detail[]>()
 const distant=new Map<Mode,ReturnType<typeof distantBody>>()
 const tyres=new Map<Motor,ReturnType<typeof rollingWheels>>()
 let contact:ReturnType<typeof roadContact>,cycles:ReturnType<typeof distantCycles>,wheels:ReturnType<typeof rollingWheels>
 let loaded=false,pending:Promise<void>|undefined
 async function prepare(){
  await pause()
  const plates=numberPlates()
  contact=roadContact(layers)
  await pause()
  const van=panelVan()
  await pause()
  cycles=distantCycles(layers)
  reflectedCycles=distantCycles(reflection)
  function reserve(mode:Mode,slot:Detail){
   const pool=detail.get(mode)??[]
   slot.root.name='Traffic '+mode;slot.root.visible=false
   if(useReflections)slot.root.traverse(o=>o.layers.set(1))
   pool.push(slot);detail.set(mode,pool)
  }
  for(const mode of models){
   await pause()
   const rig=player.rigs[mode==='van'?'taxi':mode]
   const right=rig.wheels.find(m=>m.position.x>0)!
   if(mode==='taxi'){
    wheels=rollingWheels(layers,right,true)
    reflectedWheels=rollingWheels(reflection,right,true)
   }
   if(mode!=='van')tyres.set(mode,rollingWheels(layers,right))
   const body=mode==='van'?van:trafficShell(rig.body)
   // Preserve ParkShell's translation and quantisation scale while baking
   // it into an instanced mesh. The tyres turn in a separate draw.
   const low=mode==='van'?van:new T.Group().add(rig.low.getObjectByName('ParkShell')!.clone())
   distant.set(mode,distantBody(layers,low,mode))
   reflected.set(mode,distantBody(reflection,low,mode))
   for(let i=0;i<2;i++){
    await pause()
    reserve(mode,await automobile(body,mode,plates))
   }
  }
  tyres.set('van',tyres.get('taxi')!)
  distant.set('bus',distantBody(layers,bus,'bus'))
  reflected.set('bus',distantBody(reflection,bus,'bus'))
  for(let i=0;i<3;i++)reserve('bus',doubleDecker(bus))
  for(let i=0;i<2;i++){await pause();reserve('bike',await bicycle())}
  scene.add(group)
  loaded=true
 }
 const state=new Map<number,Track>()
 const order:{v:TrafficBody,d:number}[]=[]
 const at=new T.Object3D()
 const frustum=new T.Frustum(),view=new T.Matrix4(),envelope=new T.Sphere()
 let frame=0
 function update(vehicles:readonly TrafficBody[],position:T.Vector3,dt:number){
  if(!loaded)return
  layers.clear();reflection.clear()
  for(const slots of detail.values())for(const slot of slots)slot.used=false
  frame++
  if(camera){
   camera.updateWorldMatrix(true,false)
   view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
   frustum.setFromProjectionMatrix(view,camera.coordinateSystem,camera.reversedDepth)
  }
  let n=0
  for(const v of vehicles){
   const d=(v.x-position.x)**2+(v.z-position.z)**2+(v.y-position.y)**2
   // Keep everything close enough for a reflected vehicle, including
   // bodies just behind the camera. Outside that band the simplified
   // models are main-view only. Include the projected headlight patch.
   if(camera&&d>(range[v.mode]+4)**2){
    envelope.center.set(v.x,v.y+1,v.z)
    envelope.radius=size[v.mode].l+(d<99**2?6.6:1.7)
    if(!frustum.intersectsSphere(envelope))continue
   }
   const item=order[n]??(order[n]={v,d})
   item.v=v;item.d=d;n++
  }
  order.length=n
  order.sort((a,b)=>a.d-b.d)
  let budget=7
  for(const {v,d} of order){
   const mode=v.mode,slots=detail.get(mode)!
   let t=state.get(v.id)
   if(!t||t.mode!==mode){
    const seed=Math.imul(v.id^(v.id>>>16),0x45d9f3b)>>>0,colors=paintwork[mode]
    t={mode,seed,serial:frame,spin:0,phase:0,paint:new T.Color(colors[seed%colors.length])}
    state.set(v.id,t)
   }
   t.serial=frame
   const ds=v.speed*dt
   t.spin=(t.spin-ds/size[mode].r)%(2*Math.PI)
   if(mode==='bike'&&!v.braking)t.phase=(t.phase+ds*(1.2-.034*Math.min(13,Math.abs(v.speed))))%(2*Math.PI)
   at.position.set(v.x,v.y,v.z)
   at.rotation.set(v.pitch,v.angle,0,'YXZ')
   at.updateMatrix()
   let close:Detail|undefined
   if(mode==='bus'&&v.id===-1&&d<120**2)close=slots[0]
   else if(budget&&d<(range[mode]+4)**2){
    close=slots.find(r=>!r.used&&r.owner===v.id)
    if(!close&&d<range[mode]**2)close=slots.find((r,i)=>!r.used&&(!r.root.visible||r.owner!==-1)&&(mode!=='bus'||i!==0))
    if(close)budget--
   }
   if(close){
    close.owner=v.id;close.used=true
    const root=close.root
    if(!root.parent)group.add(root)
    root.visible=true;root.userData.trafficId=v.id
    root.position.copy(at.position);root.quaternion.copy(at.quaternion)
    close.draw(v,t,dt)
    if(useReflections&&mode==='bike')reflectedCycles(at.matrix,t.phase)
    else if(useReflections){
     reflected.get(mode)!(at.matrix,t.paint,v.braking)
     if(mode!=='bus')reflectedWheels(v,at.matrix,t.spin)
    }
   }else if(mode==='bike')cycles(at.matrix,t.phase)
   else distant.get(mode)!(at.matrix,t.paint,v.braking)
   if(mode!=='bus'&&mode!=='bike')(close?tyres.get(mode)!:wheels)(v,at.matrix,t.spin)
   if(mode!=='bike'||!close)contact(v,at.matrix,d)
  }
  for(const slots of detail.values())for(const slot of slots)if(!slot.used&&slot.root.visible){
   slot.root.visible=false;slot.root.removeFromParent();slot.owner=undefined
  }
  for(const [id,s] of state)if(s.serial!==frame)state.delete(id)
  layers.flush();reflection.flush()
 }
 function samples():T.Object3D[]{
  if(!loaded)return []
  const all:T.Object3D[]=group.children.filter(o=>o instanceof T.InstancedMesh)
  // Only one skinned rig per class is needed for first-use preparation.
  for(const mode of ['taxi','bus','van','bike'] as const)all.push(detail.get(mode)![0].root)
  return all
 }
 return {ready:()=>pending??=prepare(),samples,update}
}
