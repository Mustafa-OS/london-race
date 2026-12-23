import * as T from 'three/webgpu'
import {loader} from './westminster'
import {radial} from './post'
import {prefs} from './quality'
import type {Car} from '../move/car'
export const fleet={hatch:[.923,2.04],sport:[.985,2.22],electric:[.996,2.29],taxi:[.966,2.355]}
export type Model=keyof typeof fleet
const cached=new Map<Model,Promise<T.Group>>()
export async function vehicle(name:Model){
 if(!cached.has(name))cached.set(name,loader.loadAsync('/art/'+name+'.glb').then(g=>g.scene))
 const body=(await cached.get(name)!).clone()
 const root=new T.Group()
 root.add(body)
 const [w,l]=fleet[name]
 const wheels:T.Group[]=[]
 const map=radial()
 const red=new T.SpriteMaterial({color:0xff1003,map,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 body.traverse(o=>{
  if(o instanceof T.Mesh){
   o.castShadow=true
   const m=o.material
   if(['255774','c8461e','bec9c4','20212a','162536'].includes(m.name)){
    m.roughness=.22;m.metalness=.46;m.envMapIntensity=1.28
    if(m.name==='162536'){m.roughness=.14;m.metalness=.92;m.color.setHex(0x475364)}
   }
  }
 })
 for(const s of [-1,1]){
  const light=new T.Sprite(red)
  light.position.set(.62*w*s,.74,l+.1);light.scale.set(1.24,.6,1);body.add(light)
  for(const end of [-1,1]){
   const wheel=new T.Group()
   wheel.position.set(s*w,.324,end*l*.635)
   for(const [radius,x,color] of [[.332,.004,0x101015],[.233,.028,0xaaaaac],[.19,.039,0x1b1c25],[.057,.051,0xbac1c3]]){
    const mesh=new T.Mesh(new T.CylinderGeometry(radius,radius,.055,24),new T.MeshStandardMaterial({color,metalness:.46}))
    mesh.rotation.z=Math.PI/2;mesh.position.x=s*x
    wheel.add(mesh)
   }
   for(let i=0;i<5;i++){
    const spoke=new T.Mesh(new T.BoxGeometry(.014,.411,.029),new T.MeshStandardMaterial({color:0xe3ded8,metalness:.67}))
    spoke.position.x=s*.071;spoke.rotation.x=Math.PI*i/5;wheel.add(spoke)
   }
   root.add(wheel);wheels.push(wheel)
  }
 }
 for(const side of [-1,1]){
  const streak=new T.Mesh(new T.PlaneGeometry(.94,4.9),new T.MeshBasicMaterial({map,transparent:true,blending:T.AdditiveBlending,depthWrite:false,color:0xff2810,opacity:.62}))
  streak.rotation.x=-Math.PI/2;streak.position.set(.63*w*side,.067,l+1.03)
  root.add(streak)
 }
 const contact=new T.Mesh(new T.PlaneGeometry(4.8,7.7),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,color:0x080713,opacity:.94}))
 contact.rotation.x=-Math.PI/2;contact.position.y=.045
 root.add(contact)
 const shadow=contact.clone()
 shadow.scale.set(.94,1.35,1);shadow.position.set(1.14,.064,1.64)
 root.add(shadow)
 const spray=new T.Group()
 for(let j=0;j<16;j++)spray.add(new T.Sprite(new T.SpriteMaterial({map,transparent:true,opacity:.12,color:0xc5def0,depthWrite:false})))
 root.add(spray)
 let spin=0
 return {root,update(c:Car,dt:number,braking:boolean){
  spin-=c.speed*dt/.325
  for(const wheel of wheels){wheel.rotation.order='YXZ';wheel.rotation.x=spin;wheel.rotation.y=wheel.position.z<0?-c.steer*.48:0}
  body.rotation.z=c.steer*c.speed*.002
  red.opacity=braking?1:.56
  spray.visible=prefs.spray&&Math.abs(c.speed)>5
  if(spray.visible)spray.children.forEach((s,i)=>{
   const age=(performance.now()*.002+i/16)%1
   s.position.set((i%2?1:-1)*(.92+age*.27),.17+age*.55,1.35+age*Math.abs(c.speed)*.16)
   s.scale.setScalar(.44+.75*age)
  })
 }}
}
