import * as T from 'three/webgpu'
import {type Hub,type Mode,optionsAt,names} from './options'
import type {Point} from '../world/tiles'
import type {Parking,Parked} from '../world/parking'
import {kerbside} from '../world/kerbside'
import {clearance} from '../world/clearance'
import {jetty} from '../world/jetty'
import {distance} from '../game/places'
import {state,show,tip,$} from '../ui/settings'
import type {Player} from './drive'
import type {mapUI} from '../ui/worldMap'
import {nearbyRide,outdoors,safeFeet,stepOut} from './onFoot'
import {undock} from './undock'
import {mooring} from './mooring'

export function switching(scene:T.Scene,player:Player,map:ReturnType<typeof mapUI>,parking:Parking){
 const {car}=player,w=car.world,p=car.position
 const jet=jetty(scene,w),solids=clearance(w,()=>parking.nearby)
 const space=outdoors(w,solids.blocked,jet)
 player.configure(space)
 const types:Mode[]=['sport','taxi','electric','hatch']
 const hubs:Hub[]=[],piers:Hub[]=[]
 const pos=():Point=>[p.x,p.z]
 for(const [x,z] of w.places.docks)hubs.push({p:[x,z],offers:['bike','hatch'],radius:25})
 for(const [x,z] of w.places.piers){
  if(piers.some(h=>distance(h.p,[x,z])<40))continue
  const pier:Hub={p:[x,z],offers:['boat','bike','taxi'],radius:78}
  hubs.push(pier);piers.push(pier)
 }
 const bays=Object.entries(w.places.landmarks).map(([name,p],i)=>{
  const h:Hub={p:[...p],offers:[types[i%4],'bike',types[(i+1)%4]],radius:22}
  hubs.push(h)
  map.features.bays.push([names[h.offers[0]],h.p])
  return {name,p,h,located:false,placed:false}
 })
 const hint=document.createElement('div'),offers=document.createElement('div')
 hint.id='nearby';offers.id='offers';$('hud').append(hint,offers)
 let onTube=()=>false,previous:string|undefined,activeId:string|undefined,issued=0
 let instructed=false
 let signature='',atExit:T.Vector3|undefined,exitHubs:Hub[]=[]
 const active=()=>optionsAt(pos(),player.walking||car.kind!=='boat'?hubs:piers)
 const available=()=>atExit&&atExit.distanceToSquared(p)<5**2?[...new Set([...exitHubs,...active()])]:active()
 const refresh=()=>{parking.refresh();parking.update(p)}
 const nearest=()=>nearbyRide(p,parking.nearby,atExit&&p.distanceToSquared(atExit)<.81?previous:undefined,space.blocked)

 function collect(row:Parked){
  const start=row.mode==='bike'&&!parking.saved.has(row.id)&&row.id.includes('@')?undock(row,w,space):row
  parking.taken.add(row.id)
  parking.saved.delete(row.id)
  activeId=row.id;previous=undefined;atExit=undefined
  p.copy(start.position);car.angle=start.angle
  player.use(row.mode,row.id)
  refresh();show('drive')
  offers.replaceChildren();signature=''
  tip(names[row.mode]+'  ·  E to get out')
 }
 // Align additional club rentals with the closest road. Only use free
 // spaces, so the car a player just left does not get replaced or moved.
 function rental(origin:T.Vector3,mode:Mode,id:string,minimum=0):Parked|undefined{
  const bike=mode==='bike',radius=bike?.36:1.04
  let angle=car.angle,best=64**2
  const i=Math.floor(origin.x/250),j=Math.floor(origin.z/250)
  for(const r of w.loaded.get(i+'_'+j)?.roads??[]){
   if(r[5]!==0&&r[5]!==1)continue
   const dx=r[2]-r[0],dz=r[3]-r[1]
   const t=T.MathUtils.clamp(((origin.x-r[0])*dx+(origin.z-r[1])*dz)/(dx*dx+dz*dz||1),0,1)
   const d=(r[0]+t*dx-origin.x)**2+(r[1]+t*dz-origin.z)**2
   if(d<best){angle=Math.atan2(dx,dz);best=d}
  }
  const a=Math.sin(angle),b=Math.cos(angle)
  const clear=minimum>0?kerbside(w,origin.x,origin.z):undefined
  for(const r of [0,1.64,3,4.9,6.7,9.3,12.65,16.7,22,28]){
   if(r<minimum)continue
   for(let n=0;n<(r?16:1);n++){
    const x=origin.x+r*Math.cos(n*Math.PI/8),z=origin.z+r*Math.sin(n*Math.PI/8)
    if(!w.readyAt({x,z}))continue
    const {kind,y}=w.surface(x,z,origin.y)
    if(kind!==0&&kind!==1||clear&&kind===1)continue
    if((bike?[-.59,0,.59]:[-1.51,0,1.51]).some(l=>{
     const u=x+l*a,v=z+l*b
     return clear&&!clear(u,y,v)||space.blocked(u,y+.11,v,radius,1.55)||w.wet(u,v)&&w.surface(u,v,y).kind!==1
    }))continue
    return {position:new T.Vector3(x,y,z),angle,id,mode}
   }
  }
 }
 function swap(mode:Mode){
  const h=available().find(a=>a.offers.includes(mode))
  if(!player.walking||!h)return
  const max=mode==='boat'?118:26
  const ride=parking.nearby.find(v=>v.mode===mode&&v.position.distanceToSquared(p)<max**2)
  if(ride){collect(ride);return}
  const id='hire-'+ ++issued
  if(mode==='boat'){
   const q=mooring(w,h.p)
   if(q){collect({position:q,mode,id,angle:w.wet(q.x+45,q.z)&&w.wet(q.x-45,q.z)?-Math.PI/2:0});return}
  }else{
   const row=rental(p,mode,id)??rental(w.safeSpotNear(...h.p),mode,id)
   if(row){collect(row);return}
  }
  tip('No clear bay here · try the next dock')
 }
 function vehicleMenu(){
  const choices=player.walking?[...new Set(available().flatMap(h=>h.offers))].filter(t=>t!==player.mode||!nearest()):[]
  const key=choices.join()
  if(signature===key)return
  signature=key
  offers.replaceChildren()
  choices.forEach((value,i)=>{
   const button=document.createElement('button')
   button.textContent=(i+1)+'   '+names[value];button.onclick=()=>swap(value)
   offers.append(button)
  })
 }
 function exit(){
  player.brakeForExit(false)
  const mode=player.mode,id=activeId??'driver-'+ ++issued
  const row:Parked={mode,id,position:p.clone(),angle:car.angle}
  let point=(mode==='boat'?jet.landing(p):undefined)??stepOut(space,row)
  // A rider can reach a pier along a mapped walkway which runs over water.
  // Recover an unsupported vehicle on a real road before parking it.
  if(!point&&mode!=='boat'&&w.wet(p.x,p.z)&&space.floor(p.x,p.z,p.y)===undefined){
   row.position=w.safeSpotNear(p.x,p.z)
   point=stepOut(space,row)
  }
  if(!point){
   tip(mode==='boat'?'Pull alongside a pier to step off':'Move forward a little for a clear exit')
   return
  }
  exitHubs=active();atExit=point.clone()
  parking.saved.set(id,row);previous=id;activeId=undefined
  player.beginFoot(point);refresh()
  if(!instructed){
   tip('WASD to walk  ·  Shift to run  ·  Space to jump  ·  Drag to look')
   instructed=true
  }else tip(mode==='boat'?'Boat moored':names[mode]+' parked')
  vehicleMenu()
  onTube()
 }
 function interact(){
  const arriving=player.pending
  update()
  if(arriving&&player.walking)return
  if(!player.walking){
   if(player.pending){player.brakeForExit(false);tip('Staying in '+names[player.mode]);return}
   if(Math.abs(car.speed)>.44){player.brakeForExit(true);tip('Stopping  ·  E to cancel');return}
   exit()
  }else if(player.foot.grounded&&!onTube()){
   const ride=nearest()
   if(ride)collect(ride)
   else if(offers.childElementCount)offers.querySelector('button')?.click()
   else tip('Stand beside a parked ride or a station entrance')
  }
 }
 addEventListener('keydown',e=>{
  if(e.repeat||state.screen!=='drive')return
  if(e.code==='KeyE')interact()
  else if(player.walking&&/^Digit[1-6]$/.test(e.code))(offers.children[Number(e.key)-1] as HTMLButtonElement)?.click()
 })
 function onFoot(){
  refresh()
  let feet=safeFeet(space,p.x,p.z,p.y)
  for(let d=.6;!feet&&d<=12;d+=.6)for(let a=0;!feet&&a<Math.PI*2;a+=Math.PI/8){
   feet=safeFeet(space,p.x+d*Math.cos(a),p.z+d*Math.sin(a),p.y)
  }
  player.beginFoot(feet??p)
 }
 map.features.onTravel=()=>{
  if(player.walking)onFoot()
  else player.use(player.mode==='boat'?'hatch':player.mode,activeId)
 }
 function update(){
  jet.update(p)
  for(const boat of jet.boats)if(!parking.extras.has(boat.id)){
   parking.extras.set(boat.id,boat);parking.refresh()
  }
  for(const bay of bays){
   const {h,p:site,placed,name}=bay
   if(placed||distance(pos(),site)>470||!w.readyAt({x:site[0],z:site[1]}))continue
   if(!bay.located){
    const q=name==='Millennium Bridge'?new T.Vector3(1556,w.heightAt(1556,-1256),-1256):w.safeSpotNear(...site)
    h.p[0]=q.x;h.p[1]=q.z;bay.located=true
   }
   if(distance(pos(),h.p)>149)continue
   const q=new T.Vector3(h.p[0],w.heightAt(...h.p),h.p[1])
   parking.update(p)
   const row=rental(q,h.offers[0],'club-'+name,6)
   if(row){parking.extras.set(row.id,row);parking.refresh()}
   bay.placed=true
  }
  parking.update(p)
  if(player.pending&&Math.abs(car.speed)<=.44)exit()
  vehicleMenu()
  if(player.walking){
   const ride=nearest()
   hint.textContent=ride?'E   '+(ride.mode==='bike'?'Ride ':ride.mode==='boat'?'Board ':'Enter ')+names[ride.mode]:signature?'E   Hire a ride':''
  }else hint.textContent=player.pending?'E   Cancel stop':Math.abs(car.speed)>2?'':car.kind==='boat'?'E   Step ashore':car.kind==='bike'?'E   Dismount':'E   Get out'
 }
 return {swap,update,
  alternative(){
   const ride=nearest()
   return ride?'Return to '+names[ride.mode]:available().length?'Switch ride':''
  },
  streetRide(){
   const ride=nearest()
   if(ride)collect(ride)
   else{show('drive');vehicleMenu()}
  },vehicleMenu(){show('drive');vehicleMenu()},hubs,piers,parking,jet,onFoot,setEntrance(fn:()=>boolean){onTube=fn}}
}
