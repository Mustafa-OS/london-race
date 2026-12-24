import type {Racer} from '../move/racer'
import type {climate,Climate} from '../render/climate'
import {weatherKeys,conditions} from '../render/climate'
import {garage} from '../game/garage'
import {rounds,openingRound} from '../game/rounds'
import {timeString} from '../game/race'
import type {events} from '../game/events'
import {state,show,$} from '../ui/settings'
import {sound} from '../ui/audio'
import {enterRoom,type RaceLink} from './link'
import './friends.css'

export function friendRaces(player:Racer,air:ReturnType<typeof climate>,race:ReturnType<typeof events>){
 const stage=document.createElement('div')
 stage.innerHTML=`
 <section class="friends" data-view="friends" hidden>
 <div class="privateGrid">
 <header><svg class="wordmark" viewBox="0 0 428 155" aria-label="London Race"><use href="#london-race"/></svg>
 <h2>Multiplayer</h2><button id="exitFriends">Back</button></header>
 <article id="clubSetup">
 <div class="yourCar"><label>Driver name<input id="driverName" placeholder="Driver" maxlength="12" autocomplete="off"></label>
 <button id="friendCar" title="Open garage"></button></div>
 <div class="hostRace">
  <h3>Host a race</h3>
  <label>Track<select id="friendTrack"></select></label>
  <label>Weather<select id="friendSky"></select></label>
  <button id="makeRoom">Create room</button>
 </div>
 <div class="joinRace">
  <h3>Join friends</h3>
  <label>Room code<input id="invite" placeholder="7 characters" autocomplete="off" maxlength="7" spellcheck="false"></label>
  <p>Up to eight drivers. Use a code from a friend on this server.</p>
  <button id="joinRoom">Join room</button>
 </div>
 </article>
 <article id="clubLobby" hidden>
 <div class="hostRace"><span id="meetingTime"></span><h3 id="clubRoute"></h3>
 <div id="share"><small>Room code</small><strong id="roomCode"></strong><button id="copyRoom">Copy invite link</button></div>
 <p id="roomStatus"></p>
 <div id="roomOptions"><button id="editEvent">Change event</button><button id="lobbyCar">Garage</button></div>
 <div id="roomEditor" hidden>
  <label>Track<select id="roomTrack"></select></label>
  <label>Weather<select id="roomSky"></select></label>
  <p>All guests will need to ready up again.</p>
  <div><button id="saveEvent">Apply</button><button id="cancelEvent">Cancel</button></div>
 </div></div>
 <div class="joinRace"><h3 id="driverCount"></h3><ol id="roster"></ol>
 <button id="readyDriver">Ready up</button></div>
 </article>
 <output id="roomNotice" role="status"></output>
 </div>
 </section>
 <section data-view="raceResults" class="friends" hidden>
 <div class="privateGrid"><header><h2 id="raceOutcome">Finish</h2></header>
 <article><div class="hostRace"><span id="raceSummary"></span><h3 id="privateCourse"></h3>
 <p id="waitingOn"></p><p id="seriesWinner"></p><button id="exitResult">Leave room</button></div>
 <div class="joinRace"><h3>Results</h3><ol id="allResults"></ol>
 <button id="rematch">Rematch</button></div></article></div>
 </section>`
 document.querySelector('main')!.append(stage)
 const btn=(id:string)=>$(id) as HTMLButtonElement
 const field=(id:string)=>$(id) as HTMLInputElement
 const track=$('friendTrack') as HTMLSelectElement,sky=$('friendSky') as HTMLSelectElement
 for(const [i,r] of rounds.entries())track.add(new Option(r.name,String(i)))
 track.selectedIndex=openingRound
 for(const key of weatherKeys)sky.add(new Option(conditions[key].label,key))
 sky.value=air.key
 const route=$('roomTrack') as HTMLSelectElement,forecast=$('roomSky') as HTMLSelectElement
 for(const option of track.options)route.add(option.cloneNode(true) as HTMLOptionElement)
 for(const option of sky.options)forecast.add(option.cloneNode(true) as HTMLOptionElement)
 const editor=$('roomEditor')
 const code=field('invite')
 const name=field('driverName')
 name.value=localStorage.getItem('lr.nickname')??''
 let link:RaceLink|undefined,pending=false,started=0,oldWeather=air.key
 const local=['127.0.0.1','localhost','[::1]'].includes(location.hostname)
 const notify=(text:string)=>{$('roomNotice').textContent=text}
 function photo(n:number){
  for(const el of stage.querySelectorAll<HTMLElement>('.friends'))el.style.setProperty('--route','url(/art/circuit-'+(n+1)+'.jpg)')
 }
 track.onchange=()=>photo(track.selectedIndex)
 function setup(){
  editor.hidden=true
  $('clubSetup').hidden=false;$('clubLobby').hidden=true
  $('exitFriends').textContent='Back'
  $('friendCar').textContent=player.design.name+'   ↗'
  photo(track.selectedIndex);show('friends')
 }
 function home(){
  if(pending)return
  link?.close();link=undefined;started=0
  if(race.online)race.end()
  air.set(oldWeather,true);show('title')
 }
 $('friends').onclick=()=>{
  if(link?.closed){link=undefined;started=0}
  notify('');oldWeather=air.key;sky.value=air.key;setup()
 }
 $('exitFriends').onclick=$('exitResult').onclick=home
 addEventListener('pagehide',()=>link?.close())
 addEventListener('keydown',e=>{
  if(state.screen!=='friends')return
  if(e.code==='Escape'){
   if(editor.hidden)home()
   else{editor.hidden=true;draw()}
  }
  if(e.code==='Enter'&&e.target===code)btn('joinRoom').click()
 })
 // Build player rows as text, even on a private server.
 function row(target:HTMLElement,index:number,label:string,model:string,status:string,me:boolean,paint:string,wins:number){
  const li=document.createElement('li')
  if(me)li.className='self'
  for(const str of [String(index+1).padStart(2,'0'),label,model,status]){
   const span=document.createElement('span');span.textContent=str;li.append(span)
  }
  li.style.setProperty('--body','#'+paint)
  if(wins){
   const driver=li.children[1] as HTMLElement
   driver.dataset.wins='×'+wins
   driver.title=wins+' race '+(wins===1?'win':'wins')
  }
  target.append(li)
 }
 const ready=btn('readyDriver')
 const weatherField=$('weather') as HTMLSelectElement
 const restore=()=>{air.set(oldWeather,true);weatherField.value=oldWeather}
 let changing=false
 async function syncCar(){
  const session=link
  if(!session||session.closed||session.room.phase!=='lobby')return
  changing=true;draw()
  try{
   await session.send('car',{car:garage.indexOf(player.design),paint:player.colour})
   if(session===link&&!session.closed)notify('Car selected')
  }catch{
   if(link===session){
    session.close();link=undefined;started=0
    setup();notify('Could not update this car. Rejoin the room to try again.')
   }
  }finally{changing=false;draw()}
 }
 function draw(){
  if(!link||link.closed)return
  const {room,id,hosting,mine}=link,{drivers,phase,heat}=room
  const course=rounds[room.track],weather=room.weather as Climate
  if(phase==='lobby'){
   if(started){
    race.release();started=0;show('friends')
   }
   if(!hosting)editor.hidden=true
   $('share').hidden=$('roomStatus').hidden=!editor.hidden
   $('roomOptions').hidden=!editor.hidden
   $('editEvent').hidden=!hosting
   btn('lobbyCar').disabled=changing||(!hosting&&mine.ready)
   btn('lobbyCar').title=!hosting&&mine.ready?'Cancel ready to change cars':'Change car and colour'
   photo(editor.hidden?room.track:route.selectedIndex)
   $('clubSetup').hidden=true;$('clubLobby').hidden=false
   $('exitFriends').textContent='Leave room'
   $('roomCode').textContent=room.code
   $('meetingTime').textContent=editor.hidden?conditions[weather].label+'   /   Race '+heat:'Race '+heat
   $('clubRoute').textContent=editor.hidden?course.name:'Change event'
   $('driverCount').textContent=drivers.length+' / 8 drivers'
   $('roster').replaceChildren()
   for(const [i,a] of drivers.entries())
    row($('roster'),i,a.name,garage[a.car].name,a.id===room.host?'Host':a.ready?'Ready':'Waiting',id===a.id,a.paint,a.wins)
   ready.disabled=changing||!editor.hidden||hosting&&(drivers.length<2||drivers.some(a=>!a.ready&&a.id!==room.host))
   ready.textContent=hosting?'Start race':mine.ready?'Cancel ready':'Ready up'
   $('roomStatus').textContent=hosting?drivers.length<2?'Waiting for a friend to join':ready.disabled?'Waiting for drivers to ready up':'Everyone is ready':mine.ready?'Waiting for the host to start':'Ready up when you’re set'
   return
  }
  if(phase==='loading'&&heat!==started){
   editor.hidden=true
   $('pause').style.setProperty('--room-picture','url(/art/circuit-'+(room.track+1)+'.jpg)')
   started=heat;state.started=true;air.set(weather,true);weatherField.value=weather
   void race.start(course,link).then(()=>{
    if(link?.closed){link=undefined;started=0;notify('Could not load this race. Try again.');setup()}
   })
  }
  if(state.screen!=='raceResults')return
  const order=drivers.slice().sort((a,b)=>Number(a.out&&!a.time)-Number(b.out&&!b.time)||
   (a.time??Infinity)-(b.time??Infinity)||(b.pose?.metres??0)-(a.pose?.metres??0)||a.id-b.id)
  const rank=1+order.findIndex(d=>d.id===id)
  $('raceOutcome').textContent=!mine.time?'Timing…':rank===1?'Victory':'Position '+rank+' / '+order.length
  $('raceSummary').textContent=mine.time?timeString(mine.time):'Finish'
  $('privateCourse').textContent=course.name
  $('waitingOn').textContent=phase==='results'?hosting?'All drivers accounted for':'Waiting for a rematch':'Waiting for the remaining drivers'
  const top=drivers.filter(d=>!d.out||d.time).sort((a,b)=>b.wins-a.wins)
  $('seriesWinner').textContent=phase==='results'&&top.length&&top[0].wins?
   (top[1]?.wins===top[0].wins?'Tied at ':top[0].name+' leads with ')+top[0].wins+(top[0].wins===1?' win':' wins'):''
  $('allResults').replaceChildren()
  for(const [i,a] of order.entries())
   row($('allResults'),i,a.name,garage[a.car].name,a.time?timeString(a.time):a.out?'Left':a.pose?.paused?'Paused':'Racing',id===a.id,a.paint,a.wins)
  $('rematch').hidden=!hosting||phase!=='results'
 }
 async function join(host:boolean){
  if(pending||link)return
  if(!host&&code.value.trim().length!==7){notify('Enter the seven-character room code');code.focus();return}
  pending=true
  btn('makeRoom').disabled=btn('joinRoom').disabled=true
  notify('Connecting…')
  try{
   sound()
   link=await enterRoom({action:host?'create':'join',name:name.value,code:code.value.trim().toUpperCase(),
    track:track.selectedIndex,weather:sky.value,car:garage.indexOf(player.design),paint:player.colour})
   try{localStorage.setItem('lr.nickname',link.mine.name)}catch{/* Private storage is optional. */}
   $('copyRoom').textContent=local?'Copy room code':'Copy invite link'
   notify(local?'Local game · Open another window on this computer to join with the code.':'');draw()
   link.restore=restore;link.changed=draw
   link.lost=reason=>{
    if(race.online)race.end()
    link=undefined;started=0;setup();notify(reason)
   }
   void link.poll()
  }catch(err){notify(err instanceof Error?err.message:'Could not connect')}
  finally{pending=false;btn('makeRoom').disabled=btn('joinRoom').disabled=false}
 }
 $('makeRoom').onclick=()=>join(true)
 $('joinRoom').onclick=()=>join(false)
 $('editEvent').onclick=()=>{
  if(!link?.hosting)return
  route.selectedIndex=link.room.track;forecast.value=link.room.weather
  editor.hidden=false;draw();route.focus()
 }
 route.onchange=()=>photo(route.selectedIndex)
 $('cancelEvent').onclick=()=>{editor.hidden=true;draw()}
 $('saveEvent').onclick=async()=>{
  if(!link?.hosting)return
  btn('saveEvent').disabled=true
  try{
   await link.send('configure',{track:route.selectedIndex,weather:forecast.value})
   editor.hidden=true;draw()
  }catch(e){notify(e instanceof Error?e.message:'Could not update the race')}
  finally{btn('saveEvent').disabled=false}
 }
 ready.onclick=()=>link?.send(link.hosting?'start':'ready',{ready:!link.mine.ready,track:link.room.track,weather:link.room.weather}).catch(e=>notify(e.message))
 $('rematch').onclick=()=>link?.send('rematch').catch(e=>{$('waitingOn').textContent=e.message})
 $('copyRoom').onclick=async()=>{
  if(!link)return
  const url=local?link.room.code:location.origin+'/?room='+link.room.code
  try{await navigator.clipboard.writeText(url);$('copyRoom').textContent=local?'Code copied':'Link copied'}
  catch{notify(url)}
 }
 const invite=new URLSearchParams(location.search).get('room')
 if(invite&&/^[A-Z0-9]{7}$/i.test(invite)){code.value=invite.toUpperCase();setup()}
 return {syncCar}
}
