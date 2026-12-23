import * as T from 'three/webgpu'
import {lines,itineraries,departIn,minutesToSeconds} from './transit'
import {carriage,sign} from '../render/interior'
import {show,state,tip,$} from '../ui/settings'
import {mixSound} from '../ui/audio'
import {prefs} from '../render/quality'
import {arrive} from './travel'
import type {Player} from '../move/drive'
import type {switching} from '../move/switching'
import {distance} from './places'
import type {Point} from '../world/tiles'
type Trip=ReturnType<typeof itineraries>[number]
export function tube(scene:T.Scene,player:Player,transport:ReturnType<typeof switching>){
 const {car}=player,w=car.world,p=w.places
 const stations=p.stations.filter(s=>lines.some(l=>l.stops.includes(s[2])))
 const coords=(stop:string)=>stations.find(s=>s[2]===stop)!.slice(0,2) as Point
 const entrances=p.entrances.map(([x,z])=>{
  const pt:Point=[x,z]
  const name=stations.map(s=>s[2]).sort((a,b)=>distance(coords(a),pt)-distance(coords(b),pt))[0]
  return {pt,name}
 }).filter(e=>distance(e.pt,coords(e.name))<128)
 const markers=new T.Group()
 const meshMat=new T.MeshStandardMaterial({color:0x263048})
 for(const {pt,name} of entrances){
  const group=new T.Group()
  const pole=new T.Mesh(new T.BoxGeometry(.13,3.4,.13),meshMat)
  pole.position.y=1.7
  const board=new T.Mesh(new T.PlaneGeometry(3.65,.48),sign('↘  '+name,'#222d62','#ffffff'))
  board.material.side=T.DoubleSide
  board.position.y=3.48
  group.position.set(pt[0],5,pt[1]);group.add(board,pole);markers.add(group)
 }
 scene.add(markers)
 const panel=document.createElement('section')
 panel.dataset.view='station';panel.hidden=true;panel.className='sheet'
 panel.innerHTML='<div class="panel"><div class="kicker"><span class="bars"></span>Choose direction</div><h2 id="stationName"></h2><div class="choices" id="departures"></div><button id="leaveStation">Back to street</button><button id="other">Switch ride</button></div>'
 const hud=document.createElement('section')
 hud.dataset.view='train';hud.hidden=true
 hud.innerHTML='<div id="trip"><small id="lineName"></small><h3 id="nextStop"></h3><div id="stops"></div></div><button class="primary" id="exitTrain">E · Get off</button>'
 document.querySelector('main')!.append(panel,hud)
 let route:Trip|undefined,current='',i=0,remaining=0,exit=false,waiting=false,atStop=false
 let cabin:ReturnType<typeof carriage>|undefined
 const clock={seconds:0}
 function board(t:Trip){
  route=t;i=0;exit=atStop=false
  remaining=departIn(clock.seconds)
  waiting=true
  show('train')
  $('lineName').textContent=t.name+'  /  Towards '+t.stops.at(-1)
  $('trip').style.borderColor=t.color
  $('stops').textContent=t.stops.join('   →   ')
  cabin??=carriage()
 }
 function station(name:string){
  current=name
  $('stationName').textContent=name
  $('departures').replaceChildren()
  for(const t of itineraries(name)){
   const b=document.createElement('button')
   b.style.borderLeft='6px solid '+t.color
   b.textContent=t.name+'  →  '+t.stops.at(-1)
   b.onclick=()=>board(t)
   $('departures').append(b)
  }
  $('other').hidden=!transport.hubs.some(h=>distance(h.p,[car.position.x,car.position.z])<=h.radius)
  $('other').onclick=()=>transport.vehicleMenu()
  show('station')
 }
 const nearest=()=>entrances.find(e=>distance([car.position.x,car.position.z],e.pt)<3.55)
 transport.setEntrance(()=>{
  if(!player.walking)return false
  const e=nearest()
  if(!e)return false
  car.speed=0
  station(e.name);return true
 })
 $('leaveStation').onclick=()=>show('drive')
 async function disembark(){
  route=undefined;show('loading')
  const pt=entrances.filter(e=>e.name===current).sort((a,b)=>distance(a.pt,coords(current))-distance(b.pt,coords(current)))[0].pt
  try{
   await arrive(car,pt)
   // Leave the station facing along a clear street.
   const {x,z}=car.position
   for(let j=0;j<24;j++){
    const angle=j*Math.PI/12
    if([-8,3,6,10,15].every(n=>{
     const a=x-Math.sin(angle)*n,b=z-Math.cos(angle)*n
     return !w.solid(a,b)&&!w.wet(a,b)
    })){car.angle=angle;break}
   }
   transport.onFoot()
   show('drive')
   tip(current+' · On foot')
  }catch(e){show('drive');tip(String(e))}
 }
 function requestExit(){
  if(waiting){route=undefined;show('drive')}
  else if(atStop)void disembark()
  else exit=!exit
 }
 $('exitTrain').onclick=requestExit
 addEventListener('keydown',e=>{
  if(e.repeat)return
  if(state.screen==='station'&&e.code==='Escape')show('drive')
  else if(state.screen==='train'&&e.code==='KeyE')requestExit()
 })
 function tick(dt:number,r:T.WebGPURenderer){
  if(state.screen!=='pause')clock.seconds+=dt
  if(!route||state.screen!=='train')return false
  remaining-=dt
  if(remaining<=0){
   if(waiting||atStop){
    waiting=atStop=false
    remaining=minutesToSeconds(distance(coords(current),coords(route.stops[i])))
   }else{
    current=route.stops[i++]
    if(exit||i===route.stops.length){void disembark();return true}
    atStop=true;remaining=5
   }
  }
  const label=waiting?'Departs in '+Math.ceil(remaining)+' s':atStop?current:'Next  ·  '+route.stops[i]
  $('nextStop').textContent=label
  $('stops').textContent=route.stops.slice(i).join('   →   ')
  $('exitTrain').textContent=waiting?'Cancel':atStop?'E · Get off':exit?'E · Cancel request':'E · Get off at next stop'
  cabin!(r,clock.seconds,waiting?current:label,!atStop&&!waiting)
  mixSound(waiting||atStop?0:19,'train',prefs.sound)
  return true
 }
 return {clock,entrances,reset(){route=undefined;clock.seconds=0},tick,update(){
  markers.children.forEach((group,i)=>{
   const {pt:[x,z]}=entrances[i]
   group.visible=Math.hypot(x-car.position.x,z-car.position.z)<180
   if(group.visible){
    group.position.y=w.heightAt(x,z)
    group.lookAt(car.position.x,group.position.y,car.position.z)
   }
  })
  const e=nearest()
  if(e&&(player.walking||car.kind!=='boat'))$('nearby').textContent='E   '+e.name+' station'
 }}
}
