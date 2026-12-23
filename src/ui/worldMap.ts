import * as T from 'three/webgpu'
import {Roads,distance} from '../game/places'
import {arrive} from '../game/travel'
import {inside,request,type Point} from '../world/tiles'
import type {Player} from '../move/drive'
import {show,state,$,tip} from './settings'
import {lines as rides} from '../game/transit'
import {canRide,nextBend,type Entry} from '../game/gazetteer'
import {type Mode,type Plan} from '../game/directions'
import {type Layer,type Hit} from './inscriptions'
import {atlas,motion,centre} from './atlas'
import type {View} from './paper'
import './map.css'

const filters:Layer[]=['Places','Tube','Vehicles','Races']
const modes:Mode[]=['car','bike','foot','tube']
function span(text:string){
 const label=document.createElement('span');label.textContent=text
 return label
}
export function lengthText(m:number){return m<1000?Math.round(m)+' m':(m/1000).toFixed(m<10000?2:1)+' km'}
export function mapUI(scene:T.Scene,player:Player){
 const {world:w}=player.car,p=w.places
 const section=document.createElement('section')
 section.dataset.view='map';section.id='map';section.hidden=true
 section.innerHTML=`<canvas id="atlas" aria-label="Central London street map"></canvas>
 <div id="cartouche" hidden><div>Central London</div><small>Westminster &nbsp; · &nbsp; The City &nbsp; · &nbsp; Southwark</small></div>
 <header class="mapTop">
 <div id="mapBrand"><span class="bars"></span>London Race</div>
 <div id="finder"><input type="search" autocomplete="off" spellcheck="false" id="lookup" placeholder="Find a place or street" aria-label="Search London" aria-controls="matches"><div id="matches" hidden></div></div>
 <aside id="filters" aria-label="Map layers"></aside>
 <button id="closeMap">Close &nbsp; <kbd>M</kbd></button></header>
 <nav id="courseList" hidden></nav>
 <aside id="selection" hidden>
 <header><small id="explored"></small><button id="unselect" aria-label="Dismiss selection">×</button></header>
 <h3 id="target"></h3><p id="detail"></p>
 <div id="ways" aria-label="Travel mode"></div>
 <div id="estimate"></div><ol id="steps"></ol>
 <footer><button id="route">Mark route</button><button id="jump">Travel here</button></footer>
 </aside>
 <aside id="lineDetails" hidden><header><b></b><span></span><button aria-label="Show all lines">×</button></header><nav></nav></aside>
 <div id="tubeKey" aria-label="Select a Tube line" hidden></div>
 <div id="windrose"><b>N</b><i></i><i></i></div>
 <aside id="zoom"><button id="plus" aria-label="Zoom in">+</button><button id="minus" aria-label="Zoom out">−</button><button aria-label="Centre on player" id="self">◎</button><button aria-label="Whole map" id="extent">⛶</button></aside>
 <footer id="mapFoot">
 <div id="ruler"><span></span></div>
 <div class="legend"><span>Bike dock</span><span>Pier</span><span>Car bay</span><span>Rideable station</span><span>Other station</span><span>Race</span></div>
 <button id="keyToggle">Tube lines</button>
 <small id="legal">© OpenStreetMap contributors<br>Contains Environment Agency data</small>
 </footer><div id="indexLoad">Opening street atlas…</div>`
 document.querySelector('main')!.append(section)
 const guide=document.createElement('div')
 guide.id='navigate';guide.hidden=true
 guide.innerHTML='<b>↑</b><span></span>'
 $('hud').append(guide)
 const c=$('atlas') as HTMLCanvasElement,search=$('lookup') as HTMLInputElement
 const here=():Point=>[player.car.position.x,player.car.position.z]
 const found=new Set<string>(JSON.parse(localStorage.getItem('lr.places')??'["Big Ben","Hyde Park","St Paul\'s","Tower Bridge"]'))
 const landmarks=Object.entries(p.landmarks)
 const layers=new Set<Layer>(filters)
 const beam=new T.Mesh(new T.CylinderGeometry(.65,2,125,12),new T.MeshBasicMaterial({color:0xff4823,transparent:true,opacity:.73,depthWrite:false}))
 scene.add(beam);beam.visible=false
 const features={locked:false,races:[] as [string,Point][],bays:[] as [string,Point][],start:(_name:string)=>{},onTravel:()=>{}}
 let loading:Promise<Roads>|undefined,roads:Roads|undefined
 let compiling:ReturnType<typeof atlas>|undefined,book:Awaited<ReturnType<typeof atlas>>|undefined
 let hits:Hit[]=[],focus:Entry|undefined,mark:Entry|undefined
 let mode:Mode='car',chosen:Mode='car',plan:Plan|undefined,active:Plan|undefined
 let highlight:string|undefined,showKey:boolean|undefined,results:Entry[]=[],cursor=0
 const map=motion(c,draw,hit)
 async function getRoads(){
  loading??=request('/map/roads.json').then(data=>new Roads(data)).catch(e=>{loading=undefined;throw e})
  return roads=await loading
 }
 function button(text:string,click:()=>void){
  const b=document.createElement('button')
  b.textContent=text;b.onclick=click
  return b
 }
 for(const k of filters){
  const b=button(k,()=>{
   if(layers.has(k))layers.delete(k);else layers.add(k)
   b.setAttribute('aria-pressed',String(layers.has(k)))
   if(k==='Tube'){highlight=undefined;showKey=undefined}
   else if(highlight){highlight=undefined;showKey=false}
   map.redraw()
  })
  b.setAttribute('aria-pressed','true')
  $('filters').append(b)
 }
 function draw(v:View){
  if(state.screen!=='map'||!book)return
  const s=v.scale
  const cap=innerHeight/2+(-1787-v.cz)*s
  $('cartouche').hidden=!!focus||!!highlight||cap<(innerHeight<910?167:223)||s>.32
  $('lineDetails').hidden=!highlight
  for(const b of $('tubeKey').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.textContent===highlight))
  const foot=innerHeight/2-(400-v.cz)*s
  $('tubeKey').hidden=!layers.has('Tube')||!(showKey??(!focus&&foot>=184&&s<=.32))
  $('keyToggle').setAttribute('aria-expanded',String(!$('tubeKey').hidden))
  const blocked:number[][]=[]
  for(const id of ['lineDetails','selection','zoom','windrose','tubeKey','mapFoot','cartouche']){
   const el=$(id)
   if(el.hidden)continue
   const r=el.getBoundingClientRect()
   if(r.width)blocked.push([r.x+r.width/2,r.y+r.height/2,r.width/2+6,r.height/2+5])
  }
  const header=$('filters').parentElement!.offsetHeight
  blocked.push([innerWidth/2,header/2,innerWidth/2,header/2+5])
  const units=[1000,500,250,200,100,50,25,20,10,5].find(n=>n*s<=136)!
  $('ruler').style.width=units*s+'px'
  $('ruler').firstElementChild!.textContent=lengthText(units)
  hits=book.draw(c,v,{here:here(),yaw:player.car.angle,focus,layers,highlight,mark:highlight?undefined:mark?.pt,plan:highlight?undefined:course??(focus?plan:active),blocked})
 }
 function hit(x:number,y:number){
  dismissSearch()
  $('courseList').hidden=true
  const entry=hits.find(a=>Math.abs(a.x-x)<a.w+4&&Math.abs(a.y-y)<a.h+4)?.entry
  if(entry){inspect(entry);return}
  const pt=map.world(x,y)
  if(!inside(...pt,p.bounds)){dismiss();return}
  inspect({name:'Map pin',pt,kind:'Map pin'})
 }
 function selectLine(name?:string){
  highlight=name===highlight?undefined:name
  focus=undefined;plan=undefined
  $('selection').hidden=$('courseList').hidden=true
  showKey=true
  dismissSearch()
  if(!highlight){map.finish(centre());return}
  const services=book!.rail.lines.filter(l=>l.name===name)
  const panel=$('lineDetails'),stops=panel.querySelector('nav')!
  panel.querySelector('b')!.textContent=name+' line'
  const ride=rides.find(l=>l.name===name)
  panel.querySelector('span')!.textContent=ride?'Ride between '+ride.stops[0]+' and '+ride.stops.at(-1):'Map only'
  stops.replaceChildren()
  for(const service of services){
   const row=document.createElement('div')
   for(const n of service.stops){
    const e=book!.entries.find(e=>e.kind==='Station'&&e.name===n)
    if(!e)continue
    const b=button(n,()=>inspect(e,true))
    b.classList.toggle('ride',!!ride?.stops.includes(n))
    row.append(b)
   }
   if(!row.children.length)row.textContent='No stops inside the city boundary'
   stops.append(row)
  }
  let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
  for(const line of services)for(const path of line.paths)for(const [x,z] of path){
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,z);b=Math.max(b,z)
  }
  const scale=Math.min((innerWidth-195)/(r-l+10),(innerHeight-432)/(b-t+10),2.3)
  const view=centre()
  map.finish(scale>view.scale?{cx:(l+r)/2,cz:(t+b)/2,scale}:view)
 }
 $('lineDetails').querySelector('button')!.onclick=()=>selectLine()
 function key(){
  $('tubeKey').replaceChildren()
  for(const [name,colour] of book!.lines){
   const item=button(name,()=>selectLine(name))
   item.style.setProperty('--rail',name==='Jubilee'?'#727d8a':name==='Piccadilly'?'#273eab':colour)
   $('tubeKey').append(item)
  }
 }
 function dismissSearch(){
  $('matches').hidden=true;search.blur()
 }
 function selectResult(){
  if(results[cursor])inspect(results[cursor],true)
 }
 function find(){
  if(!book)return
  results=book.search(search.value,here());cursor=0
  const list=$('matches')
  list.replaceChildren()
  list.hidden=!search.value.trim()
  if(!results.length)list.append(span('No matches in this area'))
  for(const [i,e] of results.entries()){
   const b=button('',()=>inspect(e,true))
   b.append(span(e.name),span(e.kind+'  ·  '+lengthText(distance(here(),e.pt))))
   b.classList.toggle('highlight',i===0);list.append(b)
  }
 }
 search.oninput=search.onfocus=find
 search.onkeydown=e=>{
  e.stopPropagation()
  if(e.code==='Escape'){e.preventDefault();search.value='';dismissSearch()}
  if(e.code==='Enter'){e.preventDefault();selectResult()}
  if(!results.length||!['ArrowUp','ArrowDown'].includes(e.code))return
  e.preventDefault();cursor=(cursor+(e.code==='ArrowUp'?-1:1)+results.length)%results.length
  for(const [i,b] of [...$('matches').children].entries())b.classList.toggle('highlight',i===cursor)
  $('matches').children[cursor].scrollIntoView({block:'nearest'})
 }
 const same=()=>!!mark&&!!focus&&distance(mark.pt,focus.pt)<2&&mode===chosen
 function details(){
  if(!focus)return
  const {name,kind,pt,hint}=focus,race=kind==='Race',known=kind==='Landmark'&&found.has(name)
  $('selection').hidden=false
  $('target').textContent=name
  $('explored').textContent=(known?'Discovered':kind)+'   /   '+lengthText(distance(here(),pt))
  $('jump').hidden=features.locked||(!known&&!race)
  $('jump').textContent=race?'Start race':'Travel here'
  $('detail').textContent=kind==='Station'?((hint||'Tube')+'   ·   '+(canRide(name)?'Rideable station':'Map only')):hint??''
  $('ways').hidden=$('route').hidden=features.locked
  $('steps').replaceChildren()
  $('estimate').textContent=''
  if(features.locked)return
  for(const b of $('ways').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.mode===mode))
  $('route').textContent=same()?'Clear route':'Mark route'
  ;($('route') as HTMLButtonElement).disabled=!!book&&!plan&&!same()
  if(!plan){
   $('estimate').textContent=book?'No '+(mode==='tube'?'rideable Tube':mode)+' route here':'Finding a route…'
   return
  }
  const seconds=Math.round(plan.seconds)
  $('estimate').textContent=lengthText(plan.metres)+'   ·   '+(seconds<60?seconds+' sec':Math.round(seconds/60)+' min')
  for(const line of plan.steps){
   const li=document.createElement('li');li.textContent=line
   $('steps').append(li)
  }
  $('steps').scrollTop=0
 }
 function plot(){
  if(!focus||features.locked){plan=undefined;return}
  plan=book?.route(mode,here(),focus.pt)
 }
 function inspect(e:Entry,refocus=false){
  search.value='';dismissSearch();showKey=false;highlight=undefined
  focus=e;plot();details();map.redraw()
  if(refocus||map.view.scale*(e.pt[0]-map.view.cx)+innerWidth/2<$('selection').getBoundingClientRect().right+28){
   const scale=Math.max(1.38,map.view.scale)
   map.glide({cx:e.pt[0]-Math.min(innerWidth*.136,180)/scale,cz:e.pt[1],scale})
  }
 }
 const labels={car:'Car',bike:'Bike',foot:'Foot',tube:'Tube'}
 for(const m of modes){
  const b=button(labels[m],()=>{
   mode=m;plot();details();map.redraw()
   if(plan)fitPlan(plan)
  })
  b.dataset.mode=m;$('ways').append(b)
 }
 function fitPlan(route:Plan){
  let [a,b]=here(),u=a,v=b
  for(const leg of route.legs)for(const [x,z] of leg.points){
   a=Math.min(a,x);u=Math.max(u,x);b=Math.min(b,z);v=Math.max(v,z)
  }
  const margin=$('selection').offsetWidth+70
  const s=Math.max(centre().scale,Math.min((innerWidth-margin-146)/(u-a+36),(innerHeight-242)/(v-b+36),2.26))
  map.glide({cx:(a+u)/2-margin*.45/s,cz:(b+v)/2,scale:s})
 }
 function select(name:string,pt:Point){
  const kind=features.races.some(([n])=>n===name)?'Race':p.landmarks[name]?'Landmark':'Map pin'
  inspect({name:name||'Map pin',pt,kind})
 }
 let course:Plan|undefined
 function pin(v?:Point,path?:Point[],label='Destination'){
  course=path?{metres:0,seconds:0,steps:[],legs:[{points:path,mode:'car'}]}:undefined
  mark=v?(!features.locked&&focus&&distance(focus.pt,v)<2?focus:{name:label,kind:'Map pin',pt:v}):undefined
  chosen=mode
  active=mark&&!features.locked?(mark===focus?plan:book?.route(mode,here(),mark.pt)):undefined
  beam.visible=!!mark;guide.hidden=true
  if(mark)beam.position.set(mark.pt[0],66,mark.pt[1])
  details();map.redraw()
 }
 function dismiss(){
  focus=undefined;plan=undefined;showKey=undefined;highlight=undefined
  $('selection').hidden=true;map.redraw()
 }
 function close(){
  dismissSearch()
  show('drive')
 }
 $('unselect').onclick=dismiss
 $('keyToggle').onclick=()=>{
  const hidden=$('tubeKey').hidden
  if(!layers.has('Tube'))($('filters').children[1] as HTMLButtonElement).click()
  if(!hidden)highlight=undefined
  showKey=!!hidden;map.redraw()
 }
 $('plus').onclick=()=>map.zoom(1.48)
 $('minus').onclick=()=>map.zoom(1/1.48)
 $('self').onclick=()=>{const [cx,cz]=here();map.glide({cx,cz,scale:1.36})}
 $('extent').onclick=()=>{highlight=undefined;showKey=undefined;map.glide(centre())}
 $('route').onclick=()=>{
  if(!focus||features.locked)return
  if(same()){pin();dismiss();return}
  pin(focus.pt)
  if(plan)fitPlan(plan)
 }
 $('jump').onclick=async()=>{
  if(!focus||features.locked)return
  const {name,pt}=focus
  if(focus.kind==='Race')return features.start(name)
  if(focus.kind!=='Landmark'||!found.has(name))return
  show('loading')
  try{await arrive(player.car,pt);features.onTravel();pin();show('drive');tip(name)}
  catch(e){show('drive');tip(String(e))}
 }
 $('closeMap').onclick=close
 addEventListener('resize',()=>{if(state.screen==='map')map.redraw()})
 async function open(){
  focus=mark;plan=undefined;showKey=undefined;highlight=undefined
  mode=mark?chosen:player.walking?'foot':player.mode==='bike'?'bike':'car'
  search.value='';dismissSearch()
  $('courseList').hidden=true
  $('selection').hidden=!focus
  $('indexLoad').hidden=!!book
  show('map')
  if(!book)$('indexLoad').textContent='Opening street atlas…'
  try{
   if(!book){
    const graph=await getRoads()
    compiling??=atlas(p,features,graph)
    book=await compiling
    key()
   }
   if(state.screen!=='map')return
   plot();active=plan;details()
   $('indexLoad').hidden=true
   map.finish(centre())
   if(search.value)find()
   if(course||plan)fitPlan((course??plan)!)
  }catch(err){
   compiling=undefined
   $('indexLoad').textContent='Map unavailable  ·  Close and reopen to retry'
   console.warn('Map',err)
  }
 }
 addEventListener('keydown',e=>{
  if(e.repeat)return
  if(state.screen==='drive'&&e.code==='KeyM')void open()
  else if(state.screen==='map'){
   if(e.code==='KeyM'||e.code==='Escape')close()
   else if(e.code==='Slash'){e.preventDefault();search.focus()}
   else if(e.code==='Equal')map.zoom(1.45)
   else if(e.code==='Minus')map.zoom(1/1.45)
  }
 })
 return {features,open,pin,getRoads,select,frame([cx,cz]:Point,scale:number){map.finish({cx,cz,scale})},
 discover(){
  for(const [name,v] of landmarks)if(!found.has(name)&&distance(here(),v)<150){
   found.add(name);localStorage.setItem('lr.places',JSON.stringify([...found]))
  }
  if(!features.locked&&mark){
   const pos=here(),d=distance(pos,mark.pt)
   if(d<20){pin();tip('Destination reached');return}
   const access=active?.legs.at(-1)?.points.at(-1)
   if(access&&distance(pos,access)<9){pin();tip('Nearest access reached · '+lengthText(d)+' from pin');return}
   const target=nextBend(pos,active)??mark.pt
   const angle=Math.atan2(target[0]-pos[0],pos[1]-target[1])+player.car.angle
   guide.hidden=false
   ;(guide.firstElementChild as HTMLElement).style.transform='rotate('+angle+'rad)'
   const text=mark.name+'   ·   '+lengthText(d)
   if(guide.lastElementChild!.textContent!==text)guide.lastElementChild!.textContent=text
  }else guide.hidden=true
 }}
}
