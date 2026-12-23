import * as T from 'three/webgpu'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {daypack,runningKit} from './walker'

// pipeline/art_sources.py builds Pedal in +Z with the left foot raised.
// Apply the same scale as the runner to the rider and all contact points.
const scale=1.75/1.863,lift=.032
export const fit={
 crankY:lift+.31*scale,throw:.17*scale,pedalX:.12*scale,
 gripX:.255*scale,gripY:lift+1.105*scale,gripZ:-.465*scale,
 stemZ:-.472,saddleY:lift+.841*scale
}

function helmet(){
 const parts:T.BufferGeometry[]=[]
 function add(g:T.BufferGeometry,hex:number){
  const c=new T.Color(hex),n=g.attributes.position.count
  const colors=new T.BufferAttribute(new Float32Array(n*3),3)
  for(let i=0;i<n;i++)colors.setXYZ(i,c.r,c.g,c.b)
  parts.push(g.setAttribute('color',colors))
 }
 const ink=0x192331
 // Sweep a longer, lower tail over the nape, with a shallow brow at front.
 function shell(g:T.BufferGeometry,lift:number){
  const v=g.attributes.position
  for(let i=0;i<v.count;i++){
   const x=v.getX(i),y=v.getY(i),z=v.getZ(i)
   const depth=z<0?.177:.158
   v.setXYZ(i,x*(.127+lift),.128+.027*z+.164*y+lift*y,z*(depth+lift))
  }
  g.computeVertexNormals()
  return g
 }
 add(shell(new T.SphereGeometry(1,40,14,0,Math.PI*2,0,1.7),0),ink)
 add(shell(new T.SphereGeometry(1,40,14,0,Math.PI*2,0,1.56),.003),0xf69834)
 // Conform each tapered vent and reflector to the doubly curved shell.
 function inset(angle:number,along:number,w:number,h:number,color:number){
  const g=new T.PlaneGeometry(1,1,3,12),p=g.attributes.position
  for(let i=0;i<p.count;i++){
   const t=2*p.getY(i),a=angle+2*p.getX(i)*w*Math.sqrt(1-t*t),b=along-t*h
   p.setXYZ(i,Math.sin(a),Math.cos(a)*Math.cos(b),Math.cos(a)*Math.sin(b))
  }
  add(shell(g,.0045),color)
 }
 for(const side of [-1,1]){
  for(const f of [-1,1]){
   inset(.215*side,.845*f,.074,.485,ink)
   inset(.557*side,.65*f,.078,.546,ink)
  }
  inset(.91*side,-.31,.079,.804,ink)
  inset(1.19*side,-.5,.052,.62,0xfff1d6)
  for(const points of [[[.106,.15,.079],[.096,.055,.061],[.065,.01,.043],[.038,-.012,.068],[0,-.019,.072]],
                      [[.116,.117,-.055],[.107,.072,-.006],[.096,.055,.061]]]){
   const path=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(side*x,y,z)))
   add(new T.TubeGeometry(path,10,.0055,6),ink)
  }
  add(new T.BoxGeometry(.012,.015,.019).translate(.095*side,.053,.06),0x414856)
 }
 add(new T.SphereGeometry(1,24,8).scale(.105,.006,.054).translate(0,.142,.135),ink)
 add(new T.BoxGeometry(.064,.022,.012).translate(0,.119,-.175),ink)
 add(new T.BoxGeometry(.050,.011,.008).translate(0,.119,-.181),0xfa392c)
 const hat=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.33}))
 hat.name='Helmet'
 return hat
}

// Solve both arm segments in the unparented rig's coordinate system. Pedal
// moves the shoulder vertically but preserves its orientation. Keep the
// original elbow bend and rotate the curled fingers with the grip.
function arm(body:T.Group,side:string){
 const upper=body.getObjectByName('UpperArm'+side)!,lower=body.getObjectByName('LowerArm'+side)!
 const wrist=body.getObjectByName('Wrist'+side)!
 const joint=upper.getWorldPosition(new T.Vector3())
 const hand=wrist.getWorldPosition(new T.Vector3())
 const a=lower.getWorldPosition(new T.Vector3()).sub(joint)
 const b=hand.clone().sub(joint).sub(a)
 const lenA=a.length(),lenB=b.length()
 a.normalize();b.normalize()
 const base=upper.parent!.getWorldQuaternion(new T.Quaternion()).invert()
 const qA=upper.getWorldQuaternion(new T.Quaternion()),qB=lower.getWorldQuaternion(new T.Quaternion())
 const qHand=wrist.getWorldQuaternion(new T.Quaternion())
 const axis=new T.Vector3(),elbow=new T.Vector3(),end=new T.Vector3()
 const toUpper=new T.Quaternion(),toLower=new T.Quaternion()
 const pivot=new T.Vector3(0,0,-fit.stemZ/scale)
 return (turn:T.Quaternion,bob:number)=>{
  end.copy(hand).sub(pivot).applyQuaternion(turn).add(pivot).sub(joint)
  end.y-=bob
  const d=end.length(),along=(d*d+lenA*lenA-lenB*lenB)/(2*d)
  axis.copy(end).normalize()
  elbow.copy(a).addScaledVector(axis,-axis.dot(a)).setLength(Math.sqrt(Math.max(0,lenA*lenA-along*along)))
  elbow.addScaledVector(axis,along)
  end.sub(elbow).normalize()
  toUpper.setFromUnitVectors(a,elbow.normalize()).multiply(qA)
  toLower.setFromUnitVectors(b,end).multiply(qB)
  upper.quaternion.multiplyQuaternions(base,toUpper)
  lower.quaternion.multiplyQuaternions(toUpper.invert(),toLower)
  wrist.quaternion.multiplyQuaternions(toLower.invert(),turn).multiply(qHand)
 }
}

export function cyclist(){
 const root=new T.Group()
 root.name='Rider'
 root.rotation.y=Math.PI
 root.scale.setScalar(scale)
 root.position.y=lift
 let loading:Promise<void>|undefined
 let pose:((phase:number,steer:number)=>void)|undefined
 let phase=0,steer=0
 function ready(){
  return loading??=new GLTFLoader().loadAsync('/materials/people/hoodie.glb').then(async g=>{
   const body=g.scene
   await new Promise(resolve=>setTimeout(resolve,0))
   runningKit(body.getObjectByName('Person') as T.SkinnedMesh)
   await new Promise(resolve=>setTimeout(resolve,0))
   body.getObjectByName('Chest')!.add(daypack())
   body.getObjectByName('Head')!.add(helmet())
   const mixer=new T.AnimationMixer(body)
   const action=mixer.clipAction(T.AnimationClip.findByName(g.animations,'Pedal')!).play()
   mixer.update(0)
   const pelvis=body.getObjectByName('Body')!,rest=pelvis.position.y
   const left=arm(body,'L'),right=arm(body,'R')
   const up=new T.Vector3(0,1,0),turn=new T.Quaternion()
   pose=(cycle,angle)=>{
    action.time=cycle*action.getClip().duration
    mixer.update(0)
    turn.setFromAxisAngle(up,angle)
    const bob=pelvis.position.y-rest
    left(turn,bob);right(turn,bob)
   }
   pose(phase,steer)
   root.add(body)
  }).catch(error=>{loading=undefined;throw error})
 }
 return {root,ready,update(cycle:number,angle:number){
  phase=cycle;steer=angle
  pose?.(phase,steer)
 }}
}
