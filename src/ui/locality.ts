import type {Roads} from '../game/places'
import type {TileWorld} from '../world/tiles'
import {streetFinder,neighbourhood} from '../game/locality'
import {monument} from './silhouettes'
import './arrival.css'

export function localSigns(world:TileWorld,roads:()=>Promise<Roads>){
 const plate=document.createElement('div')
 plate.id='district'
 plate.innerHTML='<div id="arrival" hidden><canvas width="112" height="112"></canvas><div><small></small><strong></strong></div></div><div id="roadLabel"><i></i><span></span></div>'
 document.getElementById('hud')!.append(plate)
 const card=plate.querySelector<HTMLElement>('#arrival')!
 const road=plate.querySelector<HTMLElement>('#roadLabel span')!
 const icon=card.querySelector('canvas')!,g=icon.getContext('2d')!
 const landmarks=Object.entries(world.places.landmarks)
 let find:ReturnType<typeof streetFinder>|undefined,loading=false
 let current='',pending='',since=0,street='',end=0,again=0,lastX=Infinity,lastZ=Infinity
 const seen=new Map<string,number>()
 function enter(area:string,landmark:string,t:number){
  card.querySelector('small')!.textContent=landmark?area:'Now entering'
  card.querySelector('strong')!.textContent=landmark||area
  icon.hidden=!landmark
  if(landmark){
   g.clearRect(0,0,112,112)
   monument(g,landmark,56,56,96)
   seen.set(landmark,t)
  }
  card.hidden=false;end=t+3450;again=t+5700
 }
 function reset(){
  current=pending=street='';end=again=0;card.hidden=true
  seen.clear()
 }
 return {reset,update(x:number,z:number,angle:number,t:number,driving:boolean){
  if(!loading){
   loading=true
   void roads().then(r=>{find=streetFinder(r.graph)}).catch(()=>{loading=false})
  }
  if(Math.abs(lastX-x)+Math.abs(lastZ-z)>120)reset()
  lastX=x;lastZ=z
  if(t>end)card.hidden=true
  const streetName=find?.(x,z,angle,street)??''
  const area=streetName==='Strand'?'Strand':streetName==='The Mall'&&x< -620?'St James’s Park':neighbourhood(x,z)
  if(area!==pending){pending=area;since=t}
  street=streetName
  const crossing=world.raceBridge&&Math.abs(x-1556)<10
  const name=crossing&&z>=-1278&&z< -1165?'City of London School':
   crossing&&z>=-1165&&z< -897?'Millennium Bridge':street||current||area
  if(road.textContent!==name)road.textContent=name
  if(!driving||t<again)return
  const moved=!current||area!==current&&t-since>1100
  if(moved)current=area
  let closest=154,mark=''
  for(const [label,[u,v]] of landmarks){
   const d=Math.hypot(u-x,v-z)
   if(d<closest&&t-(seen.get(label)??-Infinity)>68000){closest=d;mark=label}
  }
  if(mark||moved)enter(current,mark,t)
 }}
}
