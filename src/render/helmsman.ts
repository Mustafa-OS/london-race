import * as T from 'three/webgpu'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {runningKit} from './walker'

const scale=1.75/1.863
export const station=.427,rim=.166
const up=new T.Vector3(0,1,0)

// Chest-relative buoyancy jacket. The webbing, foam panels, reflective
// strips and buckles articulate with the spine and share one draw.
function vest(){
 const parts:T.BufferGeometry[]=[]
 const orange=0xe96b24,black=0x232633,reflector=0xffecb5
 function pad(x:number,y:number,z:number,w:number,h:number,d:number,r:number,tint:number){
  const g=r>0?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d).toNonIndexed()
  g.translate(x,y,z)
  const c=new T.Color(tint),rgb=new Float32Array(3*g.attributes.position.count)
  for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i)
  parts.push(g.setAttribute('color',new T.BufferAttribute(rgb,3)))
 }
 pad(0,-.086,.016,.304,.366,.287,.068,0xc15022)
 pad(0,-.046,-.103,.288,.304,.108,.043,orange)
 pad(0,.035,-.158,.176,.016,.006,0,reflector)
 pad(0,-.112,-.159,.28,.035,.009,0,black)
 for(const s of [-1,1]){
  pad(s*.081,-.092,.146,.133,.331,.09,.038,orange)
  pad(s*.095,.093,.009,.071,.065,.236,.026,orange)
  pad(s*.087,.018,.19,.063,.052,.007,0,reflector)
  pad(s*.087,-.037,-.157,.038,.072,.008,0,reflector)
  pad(s*.155,-.112,.013,.019,.036,.228,.008,black)
 }
 pad(0,-.113,.191,.266,.035,.015,0,black)
 pad(0,-.113,.203,.071,.048,.017,.008,0x484950)
 const mesh=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.64}))
 mesh.name='Buoyancy jacket'
 return mesh
}

function pause(){
 if(typeof requestIdleCallback==='function')return new Promise<void>(done=>requestIdleCallback(()=>done(),{timeout:55}))
 return Promise.resolve()
}

// Prepare the kit and foot placement once. Each vehicle needs an independent
// skeleton, but keeps the same skin, mesh, face and cloth textures.
let template:Promise<T.Group>|undefined
async function seated(){
 const {scene,animations}=await new GLTFLoader().loadAsync('/materials/people/hoodie.glb')
 const person=scene.getObjectByName('Person') as T.SkinnedMesh
 await pause()
 runningKit(person)
 person.castShadow=true
 const sit=T.AnimationClip.findByName(animations,'SitDown')
 if(!sit)throw Error('Missing SitDown animation in hoodie rig')
 const mixer=new T.AnimationMixer(scene)
 const action=mixer.clipAction(sit).setLoop(T.LoopOnce,1)
 action.clampWhenFinished=true
 action.play();mixer.update(sit.duration)
 return scene
}

export function helmsman(boat:T.Group,wheel:T.Group){
 return seatedDriver(boat,wheel,new T.Vector3(station,.239,.121),scale,true)
}

// Wheel and driver share parent coordinates. Position is sole level, just
// beneath the ankles. The rider faces -Z and the steering column faces +Z.
export async function seatedDriver(parent:T.Group,wheel:T.Group,position:T.Vector3,bodyScale:number,withVest=false){
 const body=await (template??=seated().catch(error=>{template=undefined;throw error}))
 await pause()
 const scene=clone(body)
 const joint=(name:string)=>scene.getObjectByName(name)!
 scene.updateMatrixWorld(true)
 const chest=joint('Chest'),head=joint('Head'),torso=joint('Torso')
 if(withVest)chest.add(vest())
 // A cabin has pedals in front of the seat. The donated rig parents its
 // shoes to Root, so reapply the ankle offset after bending both knees.
 else for(const side of ['L','R']){
  const knee=joint('LowerLeg'+side),shoe=joint('Foot'+side)
  const heel=knee.worldToLocal(shoe.getWorldPosition(new T.Vector3()))
  function pitch(bone:T.Object3D,radians:number){
   const axis=new T.Vector3(1,0,0).applyQuaternion(bone.parent!.getWorldQuaternion(new T.Quaternion()).invert())
   bone.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(axis,radians))
  }
  pitch(joint('UpperLeg'+side),-.209)
  pitch(knee,side==='L'?-.652:-.698)
  pitch(shoe,-.49)
  shoe.position.copy(shoe.parent!.worldToLocal(knee.localToWorld(heel)))
 }
 const spine=torso.parent!.matrixWorld.clone(),shoulders=new T.Matrix4()
 const torsoRest=torso.quaternion.clone(),headRest=head.quaternion.clone()
 const lean=new T.Quaternion(),euler=new T.Euler()
 function chain(side:'L'|'R',sign:number){
  const shoulder=joint('Shoulder'+side),arm=joint('UpperArm'+side)
  const fore=joint('LowerArm'+side),hand=joint('Wrist'+side)
  const rest=(o:T.Object3D)=>o.getWorldQuaternion(new T.Quaternion())
  const upper=rest(arm),lower=rest(fore)
  const a=fore.position.length(),b=hand.position.length()
  const anchor=new T.Vector3(),target=anchor.clone(),wrist=anchor.clone(),axis=anchor.clone(),elbow=anchor.clone()
  const upperQ=new T.Quaternion(),lowerQ=upperQ.clone(),handQ=upperQ.clone(),parent=upperQ.clone()
  const first=up.clone().applyQuaternion(upper),second=up.clone().applyQuaternion(lower)
  // The fingers span the rim tangentially, with the thumb on the inside.
  // Orient the whole palm with the wheel before curling the distal joints.
  const radial=new T.Vector3(sign*Math.cos(.32),Math.sin(.32),0)
  const tangent=new T.Vector3(Math.sin(.32),-sign*Math.cos(.32),0)
  const reach=new T.Vector3(.18*radial.x,.18*radial.y,-.984).normalize()
  const grip=radial.clone().multiplyScalar(rim+.027*bodyScale)
  grip.z=-.022*bodyScale
  const basis=new T.Matrix4().makeBasis(tangent,reach,new T.Vector3().crossVectors(tangent,reach))
  const pose=new T.Quaternion().setFromRotationMatrix(basis)
  const flipped=new T.Quaternion().setFromAxisAngle(up,Math.PI)
  const direction=new T.Vector3()
  for(const finger of ['Index','Middle','Ring','Pinky']){
   joint(finger+'2'+side).rotateX(-1.04)
   joint(finger+'3'+side).rotateX(-.94)
  }
  joint('Thumb1'+side).rotateZ(-sign*.31).rotateX(-.465)
  joint('Thumb2'+side).rotateX(.51)
  const socket=new T.Matrix4()
  return ()=>{
   socket.multiplyMatrices(shoulders,shoulder.matrix)
   parent.setFromRotationMatrix(socket)
   anchor.copy(arm.position).applyMatrix4(socket)
   target.copy(grip).applyMatrix4(wheel.matrix).sub(scene.position).multiplyScalar(1/bodyScale)
   target.set(-target.x,target.y,-target.z)
   handQ.multiplyQuaternions(flipped,wheel.quaternion).multiply(pose)
   direction.copy(up).applyQuaternion(handQ)
   wrist.copy(target).addScaledVector(direction,-.152)
   axis.subVectors(wrist,anchor)
   const span=T.MathUtils.clamp(axis.length(),Math.abs(a-b)+.001,a+b-.001)
   axis.normalize()
   const x=(span*span+a*a-b*b)/(2*span)
   elbow.set(-sign*.62,-1,-.24)
   elbow.addScaledVector(axis,-elbow.dot(axis)).normalize().multiplyScalar(Math.sqrt(Math.max(0,a*a-x*x)))
   elbow.addScaledVector(axis,x).add(anchor)
   upperQ.setFromUnitVectors(first,axis.subVectors(elbow,anchor).normalize()).multiply(upper)
   lowerQ.setFromUnitVectors(second,axis.subVectors(wrist,elbow).normalize()).multiply(lower)
   arm.quaternion.copy(parent.invert()).multiply(upperQ)
   fore.quaternion.copy(upperQ.invert()).multiply(lowerQ)
   hand.quaternion.copy(lowerQ.invert()).multiply(handQ)
  }
 }
 const left=chain('L',-1),right=chain('R',1)
 scene.name='Rider';scene.rotation.y=Math.PI
 scene.position.copy(position)
 scene.scale.setScalar(bodyScale)
 parent.add(scene)
 const animate=(time:number,steer:number,speed:number)=>{
  torso.quaternion.copy(torsoRest).multiply(lean.setFromEuler(euler.set(speed*.066+.006*Math.sin(time*2.6),-.059*steer,.104*steer)))
  head.quaternion.copy(headRest).multiply(lean.setFromEuler(euler.set(-.043*speed,-.21*steer+.018*Math.sin(time*1.31),-.05*steer)))
  wheel.updateMatrix();torso.updateMatrix()
  shoulders.multiplyMatrices(spine,torso.matrix).multiply(chest.matrix)
  left();right()
 }
 animate(0,0,0)
 return animate
}
