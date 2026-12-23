import {show,$} from './settings'
import type {Threshold} from '../game/threshold'
import type {Journey,Trip} from '../game/journey'
import {itineraries} from '../game/transit'
import './rail.css'

function label(id:string,value:string){
 const el=$(id)
 if(el.textContent!==value)el.textContent=value
}
export function railInterface(){
 const main=document.querySelector('main')!
 function section(view:string,id:string,contents:string,classes=''){
  const panel=document.createElement('section')
  panel.dataset.view=view;panel.id=id;panel.hidden=true;panel.className=classes
  panel.innerHTML=contents;main.append(panel)
  return panel
 }
 section('station','direction',`<div class="rail-board">
 <div class="rail-head"><div class="kicker"><span class="bars"></span>Choose direction</div><h3 id="stationName"></h3></div>
 <div id="departures"></div>
 <p>Follow the guided walk or use WASD to take over. Drag to look around. Press G to resume the guide.</p>
 <footer><button id="leaveStation">Back to street</button><button id="other">Switch ride</button></footer>
 </div>`,'sheet rail-cover')
 section('railWait','railWait','<div><div class="kicker"><span class="bars"></span>Tube</div><p id="preparing"></p></div>')
 section('threshold','threshold','<div id="join"></div><p id="stepsHelp"></p>')
 function crossing(step:Threshold){
  const t=step.entering?step.length-step.distance:step.distance
  $('join').style.opacity=String(Math.max(0,1-t/.34))
  label('stepsHelp',step.paused?'Paused   ·   Esc to resume':step.guided?'WASD to walk   /   G for free movement':'WASD to walk   /   G for guidance')
 }
 section('train','railHUD',`
 <div id="railHelp"></div>
 <div id="trip"><small id="lineName"></small><h3 id="nextStop"></h3><div id="stops"></div></div>
 <div class="rail-controls">
 <button id="railGuide"><kbd>G</kbd><span id="walkMode"></span></button>
 <button id="changeLine"><kbd>T</kbd>Change trains</button>
 <button id="streetExit"><kbd>X</kbd>Way out</button>
 <button id="sit"><kbd>F</kbd><span id="poseText"></span></button>
 <button id="exitTrain"><kbd>E</kbd><span id="actionText"></span></button>
 </div>
 <section id="railHold" hidden><div><div class="kicker"><span class="bars"></span>Tube</div><h3>Paused</h3><button id="resumeTrain">Resume journey</button></div></section>`)
 function station(name:string,other:string,changing:boolean,start:(trip:Trip)=>void){
  label('stationName',name)
  $('departures').replaceChildren()
  for(const t of itineraries(name)){
   const button=document.createElement('button')
   const current=t.stops[0],end=t.stops.at(-1)!
   const subtitle=current===end?'Direct   ·   1 stop':'Next   '+current+'   ·   '+t.stops.length+' stops'
   button.innerHTML='<span class="'+(t.name==='Jubilee'?'silver':'blue')+'">'+t.name+' line</span><span><b>'+end+'</b><small>'+subtitle+'</small></span><strong>→</strong>'
   button.onclick=()=>start(t)
   $('departures').append(button)
  }
  $('other').hidden=!other
  label('other',other)
  label('leaveStation',changing?'Back to platform':'Back to street')
  show('station')
 }
 function wait(text:string){
  label('preparing',text)
  show('railWait')
 }
 function trip(j:Journey){
  const leaving=j.exit||j.out
  const route=j.line+' line   /   '+j.end
  const left=Math.max(0,Math.ceil(j.left))
  const active=j.phase==='open'||j.phase==='opening'
  $('trip').style.borderColor=j.trip.color
  label('lineName',route)
  label('nextStop',j.moving?'Next  ·  '+j.destination:j.station)
  let status=''
  if(j.moving)status=(j.exit?'Getting off':'Arriving')+' in '+left+' s'
  else if(j.changing)status='Change trains   →   Ticket hall'
  else if(j.out)status='Way out   →   '+(j.x<7.4?'Escalator':j.x<25?'Ticket hall':'Street')
  else if(j.aboard)status=j.exit?'Way out   →   Street':j.phase==='closing'?'Doors closing':j.locked?'Last stop':'Departs in '+left+' s'
  else if(j.x>25.4)status='Ticket hall   →   Gates and platforms'
  else if(j.x>7.52)status='Down to the platform'
  else if(j.phase==='approach')status='Train due in '+left+' s'
  else if(active)status=j.opening?'Board now   ·   '+left+' s':'Doors opening'
  else status='Train departing'
  label('stops',status)
  label('railHelp',(j.guided?'WASD to take over':'WASD to walk   ·   Shift to run')+'     /     Drag or ← → to look')
  $('sit').hidden=!j.canSit
  $('streetExit').hidden=j.out||j.aboard
  $('changeLine').hidden=j.aboard||j.changing
  $('railGuide').hidden=j.seated
  $('exitTrain').hidden=j.guided&&!j.aboard&&!j.out||j.locked&&j.aboard
  label('poseText',j.seated?'Stand':'Sit down')
  label('walkMode',j.guided?'Walk freely':'Guide me')
  label('actionText',j.aboard?active?'Get off':leaving?'Cancel request':'Get off at next stop':j.out?'Return to platform':'Board train')
 }
 return {station,wait,trip,crossing}
}
