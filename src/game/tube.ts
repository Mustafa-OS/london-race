import type * as T from 'three/webgpu'
import {prepareDistrict} from '../render/arrival'
import {Threshold} from './threshold'
import {Journey,type Trip} from './journey'
import {entrances,exitFor,type Entrance} from '../world/stations'
import {hallPreview} from '../render/passage'
import {stationEntrances} from '../render/entrances'
import {show,state,tip,$} from '../ui/settings'
import {railInterface} from '../ui/rail'
import {railSound,mixSound} from '../ui/audio'
import {prefs} from '../render/quality'
import {controls} from '../move/input'
import type {Player} from '../move/drive'
import type {switching} from '../move/switching'
import {distance} from './places'
import type {Point} from '../world/tiles'

export function streetYaw(angle:number,x:number,z:number,y:number,blocked:import('../move/onFoot').Blocked){
 let score=-Infinity,result=angle+Math.PI
 for(const side of [1,-1])for(const offset of [-.06,.09,-.18,.23,.38,.55,.73,1.08]){
  const yaw=angle+Math.PI+side*(Math.PI/2-offset)
  const a=Math.sin(yaw),b=Math.cos(yaw)
  let value=-Math.abs(offset+.06)*1.4
  for(let i=1;i<=17;i++){
   const d=i*.25
   if(blocked(x+a*d,y+1.19+.22*d,z+b*d,.28,.52))break
   value++
  }
  for(let i=1;i<=10;i++){
   const d=i*.44
   if(blocked(x-a*d,y+.11,z-b*d,.35,1.78))break
   value+=.55
  }
  if(value>score){score=value;result=yaw}
 }
 return result
}
export function tube(scene:T.Scene,player:Player,transport:ReturnType<typeof switching>,camera:T.PerspectiveCamera){
 const {car}=player,w=car.world
 const coords=(stop:string)=>w.places.stations.find(s=>s[2]===stop)!.slice(0,2) as Point
 const markers=stationEntrances(scene,w),ui=railInterface(),read=controls()
 let journey:Journey|undefined,source:Entrance|undefined
 let stage:ReturnType<typeof import('../render/interior').underground>|undefined
 let renderer:T.WebGPURenderer
 let ticket=0,paused=false,audio=0,nextPaint=0,preparing='',drag:number|undefined
 const clock={seconds:0}
 let crossing:Threshold|undefined,arrive:(guided:boolean)=>void
 function cross(e:Entrance,entering:boolean){
  const y=w.contact(...e.at(0,.18))?.y??w.heightAt(...e.pt)
  crossing=new Threshold(e,entering,y)
  player.human.root.visible=false
  ui.crossing(crossing)
  show('threshold')
  return new Promise<boolean>(done=>{arrive=done})
 }
 function streetWalk(step:Threshold,dt:number){
  step.advance(Math.min(dt,.085),read())
  const {x,y,z,yaw,pitch}=step.pose
  camera.position.set(x,y,z)
  camera.rotation.set(pitch,yaw,0,'YXZ')
  if(camera.fov!==71){camera.fov=71;camera.updateProjectionMatrix()}
  mixSound(step.pace,'foot',prefs.sound&&!step.paused)
  ui.crossing(step)
  if(step.through){
   crossing=undefined
   arrive(step.guided)
  }
 }
 const nearest=()=>entrances.find(e=>distance([car.position.x,car.position.z],e.pt)<3.55)
 function pause(on:boolean){
  paused=on;$('railHold').hidden=!on
  if(on)mixSound(0,'train',false)
 }
 function reset(){
  ticket++
  if(crossing){crossing=undefined;arrive(true)}
  journey=undefined;preparing='';upload=undefined;clock.seconds=0
  pause(false)
 }
 function station(name:string){
  const other=!journey&&transport.alternative()
  mixSound(0,'train',false)
  ui.station(name,other||'',!!journey,t=>void board(name,t))
 }
 transport.setEntrance(()=>{
  if(!player.walking)return false
  const e=nearest()
  if(!e)return false
  car.speed=0;source=e
  station(e.name);return true
 })
 async function board(name:string,trip:Trip){
  const key=++ticket
  ui.wait(name)
  const next=new Journey(name,trip,coords)
  // Continue from the interchange passage when changing, not the street.
  if(journey){
   next.x=journey.x;next.z=journey.z
   next.yaw=journey.yaw;next.pitch=journey.pitch
  }
  try{
   stage??=(await import('../render/interior')).underground()
   await stage.prepare(next,renderer,()=>ui.wait(name+'   ·   '+trip.name+' line'))
   if(key!==ticket)return
   if(!journey&&source){
    next.guided=await cross(source,true)
    if(key!==ticket)return
   }
   hallPreview()
   journey=next
   ui.trip(next);pause(false)
   nextPaint=audio=0
   show('train')
  }catch(error){
   if(key!==ticket)return
   console.warn('Station unavailable',error)
   if(journey)void outside(journey)
   else{show('drive');tip('Could not open station  ·  E to retry')}
  }
 }
 const portal=(name:string)=>source?.name===name?source:exitFor(name)
 let upload:ReturnType<typeof prepareDistrict>
 function warmSurface(name:string){
  if(name===preparing)return
  preparing=name
  const [x,z]=portal(name).exit
  upload=undefined
  w.update({x,z},{x:0,z:0})
  const current=journey
  void w.settled().then(()=>{
   if(current!==journey||preparing!==name||!current||current.street)return
   w.detail({x,z})
   upload=prepareDistrict(renderer,w.group,x,z)
  }).catch(error=>console.warn('Street preloading deferred',error))
 }
 async function outside(j:Journey){
  const key=++ticket
  const e=portal(j.station),[x,z]=e.exit
  ui.wait(e.name+'  ·  Way out')
  mixSound(0,'train',false)
  try{
   warmSurface(e.name)
   await w.settled()
   if(ticket!==key)return
   car.position.set(x,w.contact(x,z)?.y??w.heightAt(x,z),z)
   // Face along the pavement as we step out, leaving room for the
   // third-person camera between a shop window and the kerb.
   car.angle=streetYaw(e.angle,x,z,car.position.y,player.foot.space.blocked)
   transport.onFoot()
   transport.update()
   markers(car.position)
   upload=undefined
   await cross(e,false)
   if(ticket!==key)return
   player.update(0)
   journey=undefined
   show('drive')
   tip(j.station+'   ·   On foot')
  }catch(error){
   if(ticket!==key)return
   j.street=false;j.x=35;j.guided=false
   preparing='';show('train');pause(true)
   console.warn('Could not load the street',error)
  }
 }
 function action(key:string){
  if(crossing){
   if(key==='Escape')crossing.paused=!crossing.paused
   if(key==='KeyG')crossing.guided=!crossing.guided
   return
  }
  if(state.screen==='station'&&key==='Escape'){
   if(journey)journey.chooseLine=journey.changing=false
   show(journey?'train':'drive')
   return
  }
  const j=journey
  if(!j||state.screen!=='train')return
  if(key==='Escape'){pause(!paused);return}
  if(paused)return
  switch(key){
   case 'KeyE':j.request();break
   case 'KeyX':j.leave();break
   case 'KeyF':j.toggleSeat();break
   case 'KeyT':j.change();break
   case 'KeyG':
    if(!j.seated){j.guided=!j.guided;j.looking=0}
    break
  }
  nextPaint=0
 }
 for(const [id,key] of Object.entries({leaveStation:'Escape',streetExit:'KeyX',exitTrain:'KeyE',changeLine:'KeyT',sit:'KeyF',railGuide:'KeyG',resumeTrain:'Escape'})){
  $(id).onclick=()=>action(key)
 }
 $('other').onclick=()=>transport.streetRide()
 addEventListener('keydown',e=>{if(!e.repeat)action(e.code)})
 addEventListener('blur',()=>{
  if(crossing)crossing.paused=true
  else if(state.screen==='train')pause(true)
 })
 const canvas=$('game')
 canvas.addEventListener('pointerdown',e=>{
  if(state.screen!=='train'||e.button!==0||paused)return
  drag=e.pointerId;canvas.setPointerCapture(drag)
 })
 canvas.addEventListener('lostpointercapture',()=>{drag=undefined})
 canvas.addEventListener('pointermove',e=>{
  if(e.pointerId===drag&&state.screen==='train'&&!paused)journey?.look(-e.movementX*.0043,-e.movementY*.0043)
 })
 function tick(dt:number,r:T.WebGPURenderer){
  renderer=r
  if(crossing){streetWalk(crossing,dt);return false}
  if(state.screen!=='pause'&&!paused)clock.seconds+=dt
  if(state.screen==='railWait'||journey&&state.screen==='station')return true
  const j=journey
  if(!j||state.screen!=='train'||!stage)return false
  if(paused)return true
  j.update(Math.min(dt,.12),read())
  if(j.street){void outside(j);return true}
  if(j.chooseLine){station(j.station);return true}
  if(j.moving&&j.destination)warmSurface(j.destination)
  if(upload&&!upload())upload=undefined
  if(j.time>=nextPaint){nextPaint=j.time+.1;ui.trip(j)}
  if(j.time>=audio){audio=j.time+.034;railSound(j,prefs.sound)}
  stage.draw(j,r)
  return true
 }
 return {clock,entrances,reset,tick,get journey(){return journey},get crossing(){return crossing},update(){
  markers(car.position)
  const e=nearest()
  if(e&&(player.walking||car.kind!=='boat'))$('nearby').textContent='E   '+e.name+' station'
 }}
}
