import {MathUtils,PerspectiveCamera,Vector3} from 'three/webgpu'
import {garage,finishOptions} from '../game/garage'
import {conditions,weatherKeys} from '../render/climate'
import {modes} from '../game/pack'
import {rounds as courses,coursePath} from '../game/rounds'
import {medals,title,timeString} from '../game/race'
import {distance,type Roads} from '../game/places'
import type {Racer} from '../move/racer'
import type {events} from '../game/events'
import {prefs} from '../render/quality'
import {sound} from './audio'
import {state,show,tip,$} from './settings'
import './showroom.css'

const number=(i:number)=>String(i+1).padStart(2,'0')
const names=courses.map(r=>r.name)
export function showroom(p:Racer,camera:PerspectiveCamera,race:ReturnType<typeof events>,getRoads:()=>Promise<Roads>){
 const stage=document.createElement('div')
 stage.innerHTML=`
 <section data-view="loading" class="transfer" hidden><b class="bars"></b>Preparing grid</section>
 <section id="garage" data-view="garage" hidden>
  <header><strong><i class="bars"></i> Garage</strong><button id="leaveGarage">Back &nbsp; <kbd>Esc</kbd></button></header>
  <div class="specs">
   <small id="carNumber"></small><h2 id="carName"></h2><p id="class"></p>
   <div id="specBars"></div>
   <h4>Body colour</h4><div id="paint"></div>
   <button class="primary" id="confirm">Select car <span>→</span></button>
  </div>
  <div id="spin" aria-label="Drag to rotate the camera"><span>↔ &nbsp; Drag to orbit</span></div>
  <footer><button id="previous" aria-label="Previous car">‹</button><nav id="catalogue"></nav><button id="next" aria-label="Next car">›</button></footer>
 </section>
 <section data-view="calendar" id="calendar" hidden>
  <header><strong><i class="bars"></i> Race events</strong><button id="leaveGrid">Back &nbsp; <kbd>Esc</kbd></button></header>
  <nav id="rounds"></nav>
  <article><select id="forecast" aria-label="Race weather"></select><small id="chapter"></small><h2 id="trackName"></h2><p id="trackRoute"></p>
   <svg id="outline" viewBox="0 0 560 225" aria-label="Track layout"></svg>
   <div id="awards"></div>
   <div class="raceChoice"><div id="raceType"></div><small id="format"></small></div>
   <div id="startOptions"><button id="changeCar"></button><button class="primary" id="launch">Start race <span>→</span></button></div>
  </article>
 </section>`
 document.querySelector('main')!.append(stage)
 let back='title',previous='title',chosen=p.design,paint=p.colour,index=garage.indexOf(p.design)
 let loading=false,yaw=.84,zoom=1.29,drag:number|undefined,round=0
 const launch=$('launch') as HTMLButtonElement,confirm=$('confirm') as HTMLButtonElement
 const arrows=$('catalogue'),swatches=$('paint')
 function label(){
  $('featured').querySelector('b')!.textContent=p.design.name
  $('changeCar').textContent=p.design.name+'   ↗'
 }
 function swatch(){
  for(const item of swatches.children)item.setAttribute('aria-pressed',String(item.getAttribute('data-paint')===p.colour))
 }
 function spec(){
  const d=p.design
  $('carNumber').textContent='Series 01    /    '+number(index)+' of '+garage.length
  $('carName').textContent=d.name
  $('class').textContent=d.category+'   /   '+d.engine
  const stats:[string,number][]=[['Launch',d.accel/15.4],['Braking',d.brake/18.7],['Turn-in',d.turn/2.62],['Drift',d.slide/2.9]]
  $('specBars').innerHTML=stats.map(([label,value])=>'<div><span>'+label+'</span><i><b style="width:'+(value*100)+'%"></b></i></div>').join('')
  swatches.replaceChildren()
  for(const [i,c] of [d.paint,...finishOptions].entries()){
   const b=document.createElement('button')
   b.style.backgroundColor='#'+c;b.dataset.paint=c
   b.setAttribute('aria-label',i?['Pearl','Graphite','Scarlet','Tangerine','Citron','Racing green','Cobalt','Lagoon','Heather'][i-1]:'Factory paint')
   b.onclick=()=>{p.paint(c);swatch()}
   swatches.append(b)
  }
  swatch()
  for(const [i,b] of [...arrows.children].entries())b.setAttribute('aria-pressed',String(i===index))
  arrows.children[index].scrollIntoView({block:'nearest',inline:'center'})
 }
 async function choose(i:number){
  loading=confirm.disabled=true
  index=(i+garage.length)%garage.length
  $('carName').textContent='Loading…'
  try{
   if(!await p.select(garage[index]))return
   spec()
  }catch{
   if(garage[index]===garage[(i+garage.length)%garage.length]){
    index=garage.indexOf(p.design);spec();$('class').textContent='Car unavailable · select again to retry'
   }
  }
  loading=confirm.disabled=false
 }
 for(const [i,car] of garage.entries()){
  const b=document.createElement('button')
  b.innerHTML='<i style="background:#'+car.paint+'"></i><small>'+number(i)+'</small><b>'+car.name+'</b>'
  b.onclick=()=>void choose(i)
  arrows.append(b)
 }
 $('previous').onclick=()=>choose(index-1)
 $('next').onclick=()=>choose(index+1)
 function openCars(){
  if(race.current&&state.screen!=='finish'){tip('Finish or leave the race to change cars');return}
  back=state.screen
  chosen=p.design;paint=p.colour;index=garage.indexOf(chosen)
  yaw=.84;zoom=1.29
  show('garage');spec()
 }
 async function closeCars(save:boolean){
  if(loading)return
  if(save)p.save()
  else{
   if(chosen!==p.design)await choose(garage.indexOf(chosen))
   p.paint(paint)
  }
  label();drag=undefined
  p.restart();show(back)
 }
 $('confirm').onclick=()=>closeCars(true)
 $('leaveGarage').onclick=()=>closeCars(false)
 for(const id of ['collection','featured','changeCar','tune'])$(id).onclick=openCars
 const spin=$('spin')
 spin.onpointerdown=e=>{spin.setPointerCapture(e.pointerId);drag=e.clientX}
 spin.onpointermove=e=>{
  if(drag===undefined)return
  yaw-=(e.clientX-drag)*.009;drag=e.clientX
 }
 spin.onlostpointercapture=()=>{drag=undefined}
 spin.onwheel=e=>{zoom=MathUtils.clamp(zoom+e.deltaY*.002,.68,2.65)}
 label()
 const sky=$('forecast') as HTMLSelectElement
 sky.innerHTML=weatherKeys.map(key=>'<option value="'+key+'">'+conditions[key].label+'</option>').join('')
 sky.onchange=()=>{
  const weather=$('weather') as HTMLSelectElement
  weather.value=sky.value;weather.dispatchEvent(new Event('change'))
 }
 const type=$('raceType')
 function describe(){
  for(const [i,b] of [...type.children].entries())b.setAttribute('aria-pressed',String(modes[i]===race.mode))
  $('format').textContent=race.mode==='Time trial'?'Solo  /  Personal ghost':'4 cars  /  Non-contact'
 }
 for(const mode of modes){
  const b=document.createElement('button')
  b.textContent=mode
  b.onclick=()=>{race.choose(mode);describe()}
  type.append(b)
 }
 describe()
 let renderId=0
 async function circuit(index:number){
  const id=++renderId
  round=(index+courses.length)%courses.length
  const course=courses[round]
  for(const [i,b] of [...$('rounds').children].entries())b.setAttribute('aria-pressed',String(i===round))
  $('rounds').children[round].scrollIntoView({block:'nearest'})
  $('trackName').textContent=names[round]
  $('trackName').classList.toggle('long',names[round].length>13)
  $('trackRoute').textContent=title(course)
  $('chapter').textContent='Plotting route…'
  $('outline').replaceChildren()
  $('awards').innerHTML=medals(course).map((value,i)=>'<div><small>'+['Gold','Silver','Bronze'][i]+'</small>'+timeString(value)+'</div>').join('')
  const saved=race.best(course)
  $('awards').insertAdjacentHTML('beforeend','<div><small>Personal best</small>'+(saved?timeString(saved):'—')+'</div>')
  launch.disabled=true
  try{
   const roads=(await getRoads()).surface()
   if(id!==renderId)return
   const route=coursePath(roads,course)
   const length=route.slice(1).reduce((sum,q,i)=>sum+distance(q,route[i]),0)
   const x=route.map(v=>v[0]),z=route.map(v=>v[1])
   const x0=Math.min(...x),z0=Math.min(...z),w=Math.max(...x)-x0,h=Math.max(...z)-z0
   const scale=Math.min(504/w,174/h)
   const coords=route.map(([a,b])=>[280+(a-x0-w/2)*scale,113+(b-z0-h/2)*scale])
   const path=coords.map(q=>q.map(t=>t.toFixed(2)).join(',')).join(' ')
   const pin=(i:number,fill:string)=>'<circle cx="'+coords[i][0]+'" cy="'+coords[i][1]+'" r="7.4" fill="'+fill+'" stroke="#0c1725" stroke-width="3"/>'
   $('outline').innerHTML='<polyline points="'+path+'" stroke="#101820" stroke-width="10"/><polyline points="'+path+'" stroke="#eaff44" stroke-width="3.5"/>'+pin(0,'#fff')+pin(coords.length-1,'#fe6948')
   $('chapter').textContent=(course.laps>1?course.laps+' laps':'Sprint')+'   /   '+(course.laps*length/1000).toFixed(2)+' km    /    '+number(round)
   launch.disabled=false
  }catch{$('chapter').textContent='Roads unavailable · select again to retry'}
 }
 for(const [i,r] of courses.entries()){
  const b=document.createElement('button')
  b.innerHTML='<small>'+number(i)+'</small><span>'+names[i]+'<small>'+title(r)+'</small></span>'
  b.onclick=()=>circuit(i)
  $('rounds').append(b)
 }
 function openGrid(){
  if(!['title','drive','pause','finish'].includes(state.screen))return
  if(race.current)round=courses.indexOf(race.current)
  sky.value=($('weather') as HTMLSelectElement).value
  previous=state.screen;show('calendar');label();void circuit(round)
  $('changeCar').hidden=!!race.current&&previous!=='finish'
 }
 $('competition').onclick=$('toGrid').onclick=$('resultsGrid').onclick=openGrid
 $('leaveGrid').onclick=()=>show(previous)
 launch.onclick=()=>{
  sound();state.started=true
  void race.start(courses[round])
 }
 addEventListener('keydown',e=>{
  if(e.repeat||e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)return
  if(['drive','title','pause'].includes(state.screen)){
   if(e.code==='KeyG')openCars()
   if(e.code==='KeyT')openGrid()
  }else if(state.screen==='garage'){
   if(e.code==='ArrowLeft')void choose(index-1)
   if(e.code==='ArrowRight')void choose(index+1)
   if(e.code==='Escape')void closeCars(false)
   if(e.code==='Enter'&&!(e.target instanceof HTMLButtonElement))void closeCars(true)
  }else if(state.screen==='calendar'){
   if(e.code==='Escape')show(previous)
   if(e.code==='ArrowDown'||e.code==='ArrowUp')void circuit(round+(e.code==='ArrowDown'?1:-1))
   if(e.code==='Enter'&&!(e.target instanceof HTMLButtonElement))launch.click()
   if(e.code==='KeyG'&&!$('changeCar').hidden)openCars()
  }
 })
 const right=new Vector3(),aim=new Vector3()
 let clock=0
 return (dt:number)=>{
  const display=state.screen==='garage'
  if(prefs.camera)clock+=Math.min(dt,.1)
  const c=p.car
  const a=c.angle+(display?yaw:.538+.082*Math.sin(clock*.16))
  const narrow=camera.aspect<1.28
  const dist=(display?7.37:7.28)*Math.max(1,p.design.l/2.295)*Math.max(1,1.62/camera.aspect)
  camera.position.set(Math.sin(a)*dist,display?zoom:1.042+.091*Math.sin(clock*.29),Math.cos(a)*dist).add(c.position)
  right.set(Math.cos(a),0,-Math.sin(a))
  aim.copy(c.position).addScaledVector(right,-(narrow?.44:display?1.17:1.45))
  aim.y+=display?.582:narrow?1.31:.948
  camera.lookAt(aim)
  camera.fov=display?34:32.6;camera.updateProjectionMatrix()
 }
}
