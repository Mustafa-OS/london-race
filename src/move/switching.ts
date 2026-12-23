import * as T from 'three/webgpu'
import {type Hub,type Mode,optionsAt,names,canSwap} from './options'
import type {Point} from '../world/tiles'
import {distance} from '../game/places'
import {state,show,tip,$} from '../ui/settings'
import type {Player} from './drive'
import type {mapUI} from '../ui/worldMap'
import {mooring} from './mooring'
export function switching(scene:T.Scene,player:Player,map:ReturnType<typeof mapUI>){
 const {car}=player,w=car.world
 const types:Mode[]=['sport','taxi','electric','hatch']
 const hubs:Hub[]=[],piers:Hub[]=[]
 const pos=():Point=>[car.position.x,car.position.z]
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
  return {name,p,h,placed:false}
 })
 const panel=document.createElement('section')
 panel.dataset.view='switch';panel.className='sheet';panel.hidden=true
 panel.innerHTML='<div class="panel"><div class="kicker"><span class="bars"></span>Transport</div><h2>Switch ride</h2><div id="offers"></div><button id="cancel">Keep driving</button></div>'
 document.querySelector('main')!.append(panel)
 $('cancel').onclick=()=>show('drive')
 let onTube=()=>false
 const active=()=>optionsAt(pos(),car.kind==='boat'?piers:hubs)
 const moor=(p:Point)=>mooring(w,p)
 function swap(mode:Mode){
  const h=active().find(a=>canSwap(player.mode,mode,a.offers))
  if(!h)return
  const [x,z]=h.p
  const at=mode==='boat'?moor(h.p):car.kind==='boat'?w.safeSpotNear(x,z):car.position.clone()
  if(!at){tip('Move closer to the pier');return}
  car.position.copy(at)
  if(mode==='boat')car.angle=w.wet(at.x+45,at.z)&&w.wet(at.x-45,at.z)?-Math.PI/2:0
  player.use(mode);show('drive');tip(names[mode])
 }
 const hint=document.createElement('div')
 hint.id='nearby';$('hud').append(hint)
 function select(vehiclesOnly=false){
  if(!vehiclesOnly&&onTube())return
  const choices=[...new Set(active().flatMap(h=>h.offers))].filter(t=>t!==player.mode)
  if(!choices.length){
   const h=[...car.kind==='boat'?piers:hubs].sort((a,b)=>distance(pos(),a.p)-distance(pos(),b.p))[0]
   map.pin(h.p);tip('Nearest transfer · '+Math.round(distance(h.p,pos()))+' m');return
  }
  $('offers').replaceChildren()
  choices.forEach((value,i)=>{
   const button=document.createElement('button')
   button.textContent=(i+1)+'   '+names[value];button.onclick=()=>swap(value)
   $('offers').append(button)
  })
  show('switch')
 }
 addEventListener('keydown',e=>{
  if(e.repeat)return
  if(e.code==='KeyE'&&state.screen==='drive')select()
  else if(state.screen==='switch'){
   if(e.code==='Escape')show('drive')
   else if(e.code==='KeyE'||e.code==='Enter')$('offers').querySelector('button')?.click()
   else ($('offers').children[Number(e.key)-1] as HTMLButtonElement)?.click()
  }
 })
 const dockModel=new T.Mesh(new T.BoxGeometry(.2,1,.27),new T.MeshStandardMaterial({color:0x27a585}))
 const visible=new Map<Hub,T.Group>()
 map.features.onTravel=()=>player.use(player.mode==='boat'?'hatch':player.mode)
 const group=new T.Group();scene.add(group)
 function update(){
  for(const {h,p,placed,name} of bays){
   if(!placed&&distance(pos(),p)<470&&w.readyAt({x:p[0],z:p[1]})){
    const q=name==='Millennium Bridge'?new T.Vector3(1556,w.heightAt(1556,-1256),-1256):w.safeSpotNear(...p)
    h.p[0]=q.x;h.p[1]=q.z
    bays.find(b=>b.h===h)!.placed=true
   }
  }
  for(const h of hubs){
   if(distance(h.p,pos())>160){
    const previous=visible.get(h)
    if(previous){
     previous.removeFromParent()
     previous.traverse(o=>o.dispose())
     visible.delete(h)
    }
    continue
   }
   if(visible.has(h))continue
   const [x,z]=h.p
   if(!w.readyAt({x,z}))continue
   const mode=h.offers[0]
   const v=player.rigs[mode].root.clone()
   const q=mode==='boat'?moor(h.p):new T.Vector3(x,w.heightAt(x,z),z)
   if(!q)continue
   if(h.radius===22){
    for(const [a,b] of [[7,0],[-7,0],[0,7],[0,-7]]){
     if(w.solid(x+a,z+b,2)||w.wet(x+a,z+b)||w.surface(x+a,z+b).kind===3)continue
     q.set(x+a,w.heightAt(x+a,z+b),z+b);break
    }
   }
   v.position.copy(q)
   if(mode==='bike'){
    const dock=dockModel.clone()
    dock.position.set(.26,.51,-.45);v.add(dock)
   }
   group.add(v);visible.set(h,v)
  }
  for(const [h,v] of visible)v.visible=v.position.distanceTo(car.position)>(h.offers[0]===player.mode?10:h.radius===22?7.5:1.7)
  hint.textContent=active().length?'E   Switch ride':''
 }
 return {swap,update,vehicleMenu:()=>select(true),hubs,piers,setEntrance(fn:()=>boolean){onTube=fn}}
}
