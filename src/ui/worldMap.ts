import * as T from 'three/webgpu'
import {Roads,distance,project} from '../game/places'
import {arrive} from '../game/travel'
import {request,type Point} from '../world/tiles'
import type {Player} from '../move/drive'
import {show,state,$,tip} from './settings'
import './map.css'
import {lines} from '../game/transit'
export function mapUI(scene:T.Scene,player:Player){
 const {world:w}=player.car,p=w.places
 const section=document.createElement('section')
 section.dataset.view='map';section.id='map';section.hidden=true
 section.innerHTML=`<canvas id="atlas"></canvas>
 <div class="mapTop"><div class="kicker"><span class="bars"></span>Central London</div>
 <button id="closeMap">Close &nbsp; <kbd>M</kbd></button></div>
 <aside id="filters"></aside><nav id="courseList" hidden></nav><div class="legend"><span>Bike dock</span><span>Pier</span><span>Car bay</span><span>Station</span></div>
 <aside id="selection"><small id="explored">Explore</small><h3 id="target">Choose a destination</h3>
 <button id="route">Mark route</button><button id="jump">Travel here</button></aside>
 <div id="zoom"><button id="plus">+</button><button id="minus">−</button><button id="self">◎</button></div>
 <small id="legal">© OpenStreetMap contributors · Contains Environment Agency data</small>`
 document.querySelector('main')!.append(section)
 const c=$('atlas') as HTMLCanvasElement,g=c.getContext('2d')!
 const here=():Point=>[player.car.position.x,player.car.position.z]
 const found=new Set<string>(JSON.parse(localStorage.getItem('lr.places')??'["Big Ben","Hyde Park","St Paul\'s","Tower Bridge"]'))
 const landmarks=Object.entries(p.landmarks)
 const filters=new Set(['Places','Tube','Vehicles','Races'])
 const beam=new T.Mesh(new T.CylinderGeometry(.65,2,125,12),new T.MeshBasicMaterial({color:0xff4823,transparent:true,opacity:.73,depthWrite:false}))
 scene.add(beam);beam.visible=false
 let loading:Promise<Roads>|undefined,roads:Roads|undefined,route:Point[]=[],mark:Point|undefined,selected='',point=here()
 let cx=-205,cz=-680,scale=0,held=false,moved=false,ax=0,ay=0
 const view=()=>project(innerWidth,innerHeight,scale,cx,cz)
 const features={locked:false,races:[] as [string,Point][],bays:[] as [string,Point][],start:(_name:string)=>{},onTravel:()=>{}}
 async function getRoads(){
  loading??=request('/map/roads.json').then(data=>new Roads(data))
  return roads=await loading
 }
 const names=['Places','Tube','Vehicles','Races']
 for(const k of names){
  const b=document.createElement('button');b.textContent=k;b.className='on'
  b.onclick=()=>{if(filters.has(k))filters.delete(k);else filters.add(k);b.classList.toggle('on');draw()}
  $('filters').append(b)
 }
 function select(name:string,pt:Point){
  selected=name;point=pt
  const race=features.races.some(([n])=>n===name)
  $('target').textContent=name||'Map pin'
  $('explored').textContent=(race?'Race':found.has(name)?'Discovered':'Explore')+'  /  '+Math.round(distance(here(),pt))+' m'
  $('jump').hidden=features.locked||(!found.has(name)&&!race)
  $('jump').textContent=race?'Start race':'Travel here'
  $('route').textContent=mark&&distance(mark,pt)<2?'Clear route':'Mark route'
 }
 function draw(){
  if(state.screen!=='map')return
  const {toMap:xy}=view()
  c.width=innerWidth;c.height=innerHeight
  g.fillStyle='#131925';g.fillRect(0,0,c.width,c.height)
  const shape=(pts:Point[],color:string)=>{
   g.beginPath()
   for(const v of pts)g.lineTo(...xy(...v))
   g.closePath();g.fillStyle=color;g.fill()
  }
  shape(p.bounds,'#252d3b')
  g.save();g.clip()
  p.parks.forEach(a=>shape(a,'#23483f'))
  ;[...p.river,...p.lakes].forEach(a=>shape(a,'#1e597a'))
  if(roads){
   const {nodes,edges}=roads.graph
   for(const wide of [false,true]){
    g.beginPath()
    for(const [i,j,w] of edges){
     if((w>=8)!==wide)continue
     const [x,z]=xy(...nodes[i])
     if(x<-120||z<-120||x>innerWidth+120||z>innerHeight+120)continue
     g.moveTo(x,z);g.lineTo(...xy(...nodes[j]))
    }
    g.strokeStyle=wide?'#707a88':'#485161';g.lineWidth=Math.max(wide?1.5:.85,scale*(wide?7:3));g.stroke()
   }
  }
  g.restore()
  function line(path:Point[],color:string){
   g.strokeStyle=color;g.lineWidth=4;g.beginPath()
   path.forEach(v=>g.lineTo(...xy(...v)));g.stroke()
  }
  function marker(pt:Point,name:string,color:string,r:number){
   const [x,y]=xy(...pt)
   g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=color;g.fill()
   g.strokeStyle='#101522';g.lineWidth=1.6;g.stroke()
   if(!name)return
   g.font='bold 13px Arial';g.textAlign='center'
   g.fillStyle='#fff5df';g.lineWidth=4;g.strokeText(name,x,y-r-6);g.fillText(name,x,y-r-6)
  }
  if(filters.has('Tube')){
   for(const l of lines)line(l.stops.map(n=>p.stations.find(a=>a[2]===n)!.slice(0,2) as Point),l.color)
   for(const [x,y,n] of p.stations)marker([x,y],scale>.49?n:'','#c1cdff',4)
  }
  if(filters.has('Vehicles')){
   for(const [x,z] of p.docks)marker([x,z],scale>1?'Bike':'','#68d9b0',3)
   for(const [x,z] of p.piers)marker([x,z],scale>.6?'Pier':'','#56cfff',5)
   for(const [n,v] of features.bays)marker(v,scale>.45?n:'','#f8cc79',5)
  }
  line(route,'#ff593a')
  if(filters.has('Places'))for(const [n,v] of landmarks){
   const full=scale>.32||!['Parliament','Westminster Bridge','Westminster Abbey','Millennium Bridge','Hyde Park Corner'].includes(n)
   marker(v,full?n:'',found.has(n)?'#fcf2d5':'#9098a6',n===selected?9:5)
  }
  if(filters.has('Races'))for(const [n,v] of features.races)marker(v,scale>.47?n:'','#ff4b2b',8)
  if(mark)marker(mark,'Destination','#ff5836',9)
  g.save();g.translate(...xy(...here()));g.rotate(-player.car.angle)
  g.beginPath();g.moveTo(0,-14);g.lineTo(10,10);g.lineTo(0,6);g.lineTo(-10,10);g.closePath()
  g.fillStyle='#fff';g.fill();g.lineWidth=3;g.strokeStyle='#ff4b2b';g.stroke();g.restore()
 }
 function zoom(f:number,u=innerWidth/2,v=innerHeight/2){
  const [x,z]=view().toWorld(u,v)
  scale=Math.min(4,Math.max(innerWidth/10600,scale*f))
  cx=x-(u-innerWidth/2)/scale;cz=z-(v-innerHeight/2)/scale;draw()
 }
 c.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015),e.clientX,e.clientY)}
 c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);held=true;moved=false;ax=e.clientX;ay=e.clientY}
 c.onpointermove=e=>{
  if(!held)return
  if(Math.hypot(ax-e.clientX,ay-e.clientY)<3&&!moved)return
  cx+=(ax-e.clientX)/scale;cz+=(ay-e.clientY)/scale;ax=e.clientX;ay=e.clientY;moved=true;draw()
 }
 c.onpointerup=e=>{
  held=false;if(moved)return
  const pt=view().toWorld(e.clientX,e.clientY)
  const candidates:[string,Point][]=[...filters.has('Races')?features.races:[],...filters.has('Places')?landmarks:[],...filters.has('Vehicles')?features.bays:[]]
  if(filters.has('Tube'))for(const [x,z,n] of p.stations)candidates.push([n+' station',[x,z]])
  if(filters.has('Vehicles')){
   for(const [x,z,n] of p.piers)candidates.push([n||'Pier',[x,z]])
   for(const [x,z] of p.docks)candidates.push(['Bike dock',[x,z]])
  }
  const match=candidates.sort((a,b)=>distance(a[1],pt)-distance(b[1],pt))[0]
  if(match&&distance(pt,match[1])*scale<17)select(...match)
  else{select('',pt);pin(pt)}
  draw()
 }
 function pin(v?:Point){
  mark=v;beam.visible=!!v;route=v&&roads?roads.route(here(),v):[]
  if(mark)beam.position.set(mark[0],66,mark[1])
  select(selected,point);draw()
 }
 $('plus').onclick=()=>zoom(1.45);$('minus').onclick=()=>zoom(.69)
 $('self').onclick=()=>{[cx,cz]=here();scale=.68;draw()}
 $('route').onclick=()=>pin(mark&&distance(mark,point)<2?undefined:point)
 $('jump').onclick=async()=>{
  if(features.locked)return
  if(features.races.some(([n])=>n===selected))return features.start(selected)
  if(!found.has(selected))return
  show('loading')
  try{await arrive(player.car,point);features.onTravel();pin();show('drive');tip(selected)}
  catch(e){show('drive');tip(String(e))}
 }
 $('closeMap').onclick=()=>show('drive')
 addEventListener('resize',draw)
 async function open(){
  show('map');scale=Math.min(innerWidth/7950,innerHeight/2900);cx=-210;cz=-690
  select(mark?'Destination':'Westminster Bridge',mark??p.landmarks['Westminster Bridge'])
  draw()
  if(!roads)await getRoads()
  if(mark&&roads)route=roads.route(here(),mark)
  draw()
 }
 addEventListener('keydown',e=>{
  if(e.repeat)return
  if(state.screen==='drive'&&e.code==='KeyM')void open()
  else if(state.screen==='map'&&(e.code==='KeyM'||e.code==='Escape'))show('drive')
 })
 return {features,open,pin,getRoads,select,frame(centre:Point,pixels:number){
  ;[cx,cz]=centre;scale=pixels;draw()
 },discover(){
  for(const [name,v] of landmarks)if(!found.has(name)&&distance(here(),v)<150){
   found.add(name);localStorage.setItem('lr.places',JSON.stringify([...found]))
  }
  if(!features.locked&&mark&&distance(here(),mark)<20){pin();tip('Destination reached')}
 }}
}
