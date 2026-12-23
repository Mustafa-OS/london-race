import * as T from 'three/webgpu'
import {crowd,type CrowdMember} from './crowd'
import {bodywork,both,finishes,thresholds} from './tubeKit'
import {bogies,cab,driver} from './tubeCab'
import {ceiling,floor} from './tubeCabin'
import {diaphragm,ends,leaf,walls} from './tubeShell'
import {passengers,seats} from './tubeSeats'

type Line='Jubilee'|'Piccadilly'
const cars=[-2,-1,0,1,2]
const section=(name:string)=>{
 const group=new T.Group()
 group.name=name
 return group
}
export function tubeStock(line:Line,destination:string){
 const root=section(line+' stock')
 const old=line==='Piccadilly',kit=bodywork(finishes(old))
 const {print}=kit
 print.cab.update(destination)
 print.led.update(destination)
 function build(light:boolean){
  const car=section(light?'Trailer':'Saloon')
  floor(kit,light)
  ceiling(kit,light)
  walls(kit,light)
  seats(kit,light)
  ends(kit,light)
  bogies(kit)
  kit.flush(car,car.name)
  for(const d of both){
   const half=section('Sliding '+d)
   for(const z of thresholds)leaf(kit,1,z,d,light)
   kit.flush(half,half.name)
   car.add(half)
  }
  return car
 }
 const saloon=build(false),trailer=build(true)
 const cabins=[saloon,trailer,trailer.clone(),trailer.clone(),trailer.clone()]
 const leaves=cabins.map(c=>both.map(d=>c.getObjectByName('Sliding '+d)!))
 root.add(...cabins)
 const link=section('Connections')
 diaphragm(kit)
 kit.flush(link,'Flexible diaphragms')
 for(let i=-2;i<2;i++){
  const join=i===-2?link:link.clone()
  join.position.z=(i+.5)*19
  root.add(join)
 }
 for(const d of both){
  const end=section(d===-1?'Driving cab':'Rear cab')
  cab(kit,d)
  kit.flush(end,end.name)
  end.position.z=d*38
  root.add(end)
 }
 const all:CrowdMember[]=cars.flatMap(i=>passengers(old).map(p=>({...p,z:p.z+i*19,phase:p.phase+i*.33,
  style:p.style+24*Math.abs(i)})))
 all.push({...driver})
 const occupants=crowd(root,all.length)
 const visible:CrowdMember[]=[]
 const phases=all.map(p=>p.phase)
 let centre=Infinity
 function selectCar(z:number){
  const active=T.MathUtils.clamp(Math.round(z/19),-2,2)||0
  if(centre===active)return
  centre=active
  // The closest car always receives the complete interior, including
  // walking in through the furthest doors at either end of the train.
  saloon.position.z=19*active
  let index=1
  for(const i of cars)if(i!==active)cabins[index++].position.z=19*i
 }
 selectCar(0)
 function update(open:number,seconds:number,label:string,eye:T.Vector3){
  selectCar(eye.z)
  const travel=.715*T.MathUtils.clamp(open,0,1)
  for(const [a,b] of leaves){a.position.z=-travel;b.position.z=travel}
  print.glass.eye.value.copy(eye)
  print.led.update(label||destination)
  visible.length=0
  for(let i=0;i<all.length;i++){
   const p=all[i]
   if(Math.abs(eye.z-p.z)>26||Math.abs(eye.x)>22)continue
   p.phase=phases[i]+seconds*(.073+.011*(i%7))
   visible.push(p)
  }
  occupants.update(visible,eye)
 }
 return {root,ready:occupants.ready,update}
}
