import * as T from 'three/webgpu'
import type {Car} from './car'
type P=[number,number,number]
export function part(g:T.Object3D,a:P,b:P,r:number,color:number){
 const v=new T.Vector3(...a),end=new T.Vector3(...b),d=end.clone().sub(v)
 const mesh=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),12),new T.MeshStandardMaterial({color}))
 mesh.position.copy(v.lerp(end,.5));mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());g.add(mesh)
 return mesh
}
export function bike(){
 const root=new T.Group(),wheels:T.Mesh[]=[]
 const ink=0x161923,mint=0x32c7ae
 for(const z of [-.586,.586]){
  const rim=new T.Mesh(new T.TorusGeometry(.336,.038,10,40),new T.MeshStandardMaterial({color:ink}))
  rim.rotation.y=Math.PI/2;rim.position.set(0,.37,z);root.add(rim);wheels.push(rim)
  for(let i=0;i<12;i++){
   const a=i*Math.PI/12
   part(rim,[-.32*Math.cos(a),-.32*Math.sin(a),0],[.32*Math.cos(a),.32*Math.sin(a),0],.004,0xb7bec4)
  }
  part(root,[0,.37,z],[0,.94,z>0?.23:-.43],.036,mint)
  part(root,[0,.37,z],[0,.32,0],.03,mint)
 }
 part(root,[0,.32,0],[0,.99,.23],.045,mint)
 part(root,[0,.37,0],[0,.85,-.46],.069,mint)
 part(root,[-.32,1.04,-.46],[.32,1.04,-.46],.026,ink)
 part(root,[0,.96,.08],[0,.94,.39],.08,ink)
 const rider=new T.Group()
 rider.name='Rider'
 const seatParts=root.children.length
 const shell=new T.Mesh(new T.SphereGeometry(.26,24,16),new T.MeshStandardMaterial({color:0xe2512a}))
 shell.scale.set(.77,1.37,.64);shell.position.set(0,1.31,.1);shell.rotation.x=-.36;root.add(shell)
 const helmet=new T.Mesh(new T.SphereGeometry(.157,24,16),new T.MeshPhysicalMaterial({color:0xffc154,clearcoat:.7}))
 helmet.position.set(0,1.759,-.088);helmet.scale.z=1.12;root.add(helmet)
 part(root,[0,1.54,-.08],[0,1.744,-.08],.12,ink)
 const thighs:T.Mesh[]=[],shins:T.Mesh[]=[]
 for(const s of [-1,1]){
  part(root,[s*.164,1.51,.01],[s*.275,1.26,-.12],.068,0xd94b27)
  part(root,[s*.275,1.26,-.12],[s*.269,1.04,-.46],.047,ink)
  thighs.push(part(root,[s*.115,1,.2],[s*.115,.67,-.11],.086,ink))
  shins.push(part(root,[s*.115,.67,-.11],[s*.115,.3,.02],.058,ink))
 }
 rider.add(...root.children.slice(seatParts));root.add(rider)
 let phase=0
 return {root,update(c:Car,dt:number){
  phase+=dt*c.speed
  for(const m of wheels)m.rotation.z=phase/.36
  thighs.forEach((m,i)=>{
   const f=Math.sin(phase+i*Math.PI)
   m.rotation.x=.68+.39*f;m.position.y=.81+f*.055
   shins[i].position.y=.5+f*.09;shins[i].rotation.x=-.42+.42*Math.cos(phase+i*Math.PI)
  })
  root.rotation.z=-c.steer*c.speed*.025
 }}
}
