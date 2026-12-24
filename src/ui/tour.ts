import {Vector3,type PerspectiveCamera} from 'three/webgpu'
import {itinerary,flightFrame,shotSeconds} from '../game/flyover'
import type {Round,Survey} from '../game/rounds'
import type {TileWorld} from '../world/tiles'
import {prefs} from '../render/quality'
import {state} from './settings'
import './tour.css'

export function raceTour(world:TileWorld){
 const root=document.createElement('section')
 root.id='flyover'
 root.hidden=true
 root.innerHTML=`<div class="tourTop"><i class="bars"></i><b></b><span></span></div>
  <button id="skipFlight">Skip tour <kbd>Enter</kbd></button>
  <div class="tourStop"><small></small><strong></strong></div>
  <svg viewBox="0 0 400 190" aria-label="Course preview">
   <path fill="none" stroke="#041326" stroke-width="11"/>
   <path fill="none" stroke="#ffffff9c" stroke-width="5"/>
   <path fill="none" stroke="#53f6ff" pathLength="1" stroke-dasharray="1" stroke-width="6"/>
   <circle r="8" fill="white" stroke="#092034" stroke-width="3"/>
  </svg><div class="tourRun"><i></i></div>`
 document.querySelector('main')!.append(root)
 const skip=root.querySelector('button')!,label=root.querySelector('strong')!,number=root.querySelector('small')!
 const lines=root.querySelectorAll('path'),pin=root.querySelector('circle')!
 const bar=root.querySelector<HTMLElement>('.tourRun i')!
 const hint=root.querySelector('kbd')!
 let time=0,shot=-1,stops:ReturnType<typeof itinerary>=[],skipNow=false
 const visible=()=>!root.hidden
 skip.onclick=()=>{skipNow=true}
 addEventListener('keydown',event=>{
  if(!visible()||state.screen!=='drive'||event.repeat)return
  if(['Enter','Space'].includes(event.code)){
   event.preventDefault()
   skipNow=true
  }
 })
 function clear(){
  if(!stops.length)return
  stops=[]
  world.preview([])
  root.hidden=true
  delete document.body.dataset.flight
 }
 function prepare(s:Survey,r:Round){
  clear()
  if(!prefs.camera)return
  stops=itinerary(s,r,world.places.landmarks)
  world.preview(stops)
  time=0;shot=-1;skipNow=false
  root.querySelector('b')!.textContent=r.name
  root.querySelector('span')!.textContent=(s.total/1000).toFixed(2)+' km  /  '+(r.laps>1?r.laps+' laps':'Sprint')
  hint.textContent=navigator.getGamepads?.()[0]?'A':'Enter'
  const last=Math.round(s.last/r.laps)
  const points=s.points.filter((_,i)=>i<=last&&(!(i%5)||i===last))
  const xs=points.map(p=>p[0]),zs=points.map(p=>p[1])
  const x=Math.min(...xs),z=Math.min(...zs),w=Math.max(...xs)-x,h=Math.max(...zs)-z
  const scale=Math.min(368/w,158/h)
  const d=points.map(([u,v],i)=>(i?'L':'M')+(200+(u-x-w/2)*scale).toFixed(1)+' '+(95+(v-z-h/2)*scale).toFixed(1)).join('')
  for(const line of lines)line.setAttribute('d',d)
 }
 const aim=new Vector3()
 let length=0
 function begin(){
  if(!stops.length)return false
  root.hidden=false
  document.body.dataset.flight='true'
  length=lines[2].getTotalLength()
  return true
 }
 function tick(dt:number){
  if(!visible())return false
  time+=Math.min(.1,dt)
  if(time>=shotSeconds*3||skipNow||!prefs.camera||navigator.getGamepads?.()[0]?.buttons[0]?.pressed){
   clear()
   return false
  }
  return true
 }
 function frame(camera:PerspectiveCamera){
  if(!visible()||state.screen!=='drive')return
  const {x,z,cx,cz,altitude,k}=flightFrame(stops,time)
  camera.position.set(cx,altitude,cz)
  camera.lookAt(aim.set(x,9,z))
  camera.fov=44
  camera.updateProjectionMatrix()
  if(k!==shot){
   shot=k
   label.textContent=stops[k].label
   number.textContent='0'+(k+1)+'   /   03'
   root.dataset.shot=String(k)
  }
  const progress=time/(shotSeconds*3)
  bar.style.transform='scaleX('+progress+')'
  // The marker reaches the featured road during the middle shot.
  const pivot=stops[1].progress
  const route=progress<.5?2*progress*pivot:pivot+2*(progress-.5)*(1-pivot)
  lines[2].style.strokeDashoffset=String(1-route)
  const p=lines[2].getPointAtLength(route*length)
  pin.setAttribute('cx',String(p.x));pin.setAttribute('cy',String(p.y))
 }
 return {visible,prepare,begin,clear,tick,frame}
}
