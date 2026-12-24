import {applyQuality,qualities,prefs,type Quality} from '../render/quality'
import {conditions,weatherKeys,type Climate,type climate} from '../render/climate'
import {transmission} from './powertrain'
import {sound} from './audio'
import './style.css'
export const $=(id:string)=>document.getElementById(id)!
export const state={screen:'title',started:false,tip:'',tipUntil:0}
export function tip(msg:string){
 state.tip=msg;state.tipUntil=performance.now()+3100
}
export function show(screen:string){
 if(screen==='pause'&&$('resume')&&['title','drive'].includes(state.screen))$('resume').dataset.return=state.screen
 state.screen=screen
 if(screen==='pause'&&$('resume')){
  const title=$('resume').dataset.return==='title'
  $('resume').textContent=title?'Back to title':'Resume'
  $('tune').hidden=!!$('hud').dataset.racing
  $('retryRace').hidden=!$('tune').hidden||!!document.body.dataset.online
 }
 document.body.dataset.screen=screen
 for(const item of document.querySelectorAll<HTMLElement>('[data-view]'))item.hidden=item.dataset.view!==screen
}
export function settings(air:ReturnType<typeof climate>){
 const ui=document.createElement('main')
 ui.innerHTML=`
 <section id="title" data-view="title">
 <div class="launchKeys"><span><kbd>W</kbd> Gas</span><span><kbd>S</kbd> Brake</span><span><kbd>A D</kbd> Steer</span><span><kbd>Space</kbd> Drift</span><span><kbd>Shift</kbd> Boost</span><span><kbd>X</kbd> Recover</span><span><kbd>Drag</kbd> Look around</span></div>
 <div class="ignition">
 <h1 aria-label="London Race"><svg class="wordmark" viewBox="0 0 428 155"><use href="#london-race"/></svg></h1>
 <nav aria-label="Start">
 <button id="quickPlay"><span><kbd>Enter</kbd> Quick play</span><span id="quickRoute"></span><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="m7 4 8 8-8 8"/></svg></button>
 <button id="competition"><kbd>T</kbd> Select race</button>
 <button id="friends" aria-label="Race friends">Multiplayer</button>
 <button id="play">Free drive</button>
 <button id="collection"><kbd>G</kbd> Garage</button>
 <button id="options" aria-label="Settings" title="Settings"><svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" stroke-width="2" fill="none"><path d="M2 6h5m4 0h11M2 12h13m4 0h3M2 18h5m4 0h11"/><circle cx="9" cy="6" r="2"/><circle cx="17" cy="12" r="2"/><circle cx="9" cy="18" r="2"/></svg></button>
 </nav></div>
 <button id="featured"><small>Selected car</small><b></b><span>↗</span></button>
 </section>
 <section id="pause" class="sheet" data-view="pause">
 <div class="panel">
 <div class="hub">
 <button id="resume" class="primary">Back</button>
 <button id="toGrid"><small>12 tracks</small> Race events</button>
 <button id="tune"><small>Change car</small> Garage</button>
 <button id="retryRace" hidden><small>Restart</small> Retry race</button>
 </div>
 <div class="switches">
 <h2>Settings</h2><label>Weather <select id="weather">${weatherKeys.map(k=>'<option value="'+k+'">'+conditions[k].label+'</option>').join('')}</select></label><label>Quality <select id="quality">${qualities.map(q=>'<option>'+q+'</option>').join('')}</select></label>
 ${(['sound','spray','camera'] as const).map((k,i)=>'<label>'+['Sound','Tyre spray','Camera motion & tour'][i]+' <input type="checkbox" id="'+k+'"></label>').join('')}
 <details><summary>Driving controls</summary>U toggles game audio<br>
 <p>WASD or arrows to drive · Space to drift<br>Collect electric pads · Hold Shift or RB for boost<br>Drag the mouse to look around and up · Release to centre<br>Q and C to look sideways · V or R3 to look back<br>G for garage · M for map · T for tracks<br>F near a race start · R to retry · X or pad Y to recover<br>B cycles camera views · Esc to pause<br>Gamepad steering and triggers supported<br>Deep corner cuts cost speed outside Club.<br>Off track for over 5 seconds returns you to last place.</p></details>
 <details><summary>Credits</summary><p>Map © OpenStreetMap contributors, ODbL. Contains Environment Agency data © Environment Agency and/or database right, OGL v3.0. Poly Haven CC0 sky by Greg Zaal and Jarod Guest, surfaces by Rob Tuytel, Charlotte Baglioni and Dario Barresi, tree by Rico Cilliers. People by Quaternius. <a href="/credits.txt" style="color:inherit" target="_blank" rel="noopener">Full credits and licences</a>.</p></details>
 </div>
 </div></section>
 <section id="hud" data-view="drive">
 <div id="location"><small id="mode"></small><strong id="place"></strong></div>
 <div id="speed">
 <svg viewBox="0 0 200 185" id="revDial">
  <defs><radialGradient id="dialFace"><stop offset="10%" stop-color="#051423" stop-opacity=".10"/><stop offset="97%" stop-color="#020814" stop-opacity=".45"/></radialGradient></defs>
  <circle cx="100" cy="100" r="95" fill="url(#dialFace)"/>
  <g transform="rotate(145 100 100)">
   <circle cx="100" cy="100" r="88" pathLength="360" stroke="white" opacity=".32" stroke-dasharray="250 360" stroke-width="3"/>
   <circle cx="100" cy="100" r="88" pathLength="360" stroke="#ff275b" stroke-dasharray="35 360" stroke-dashoffset="-215" stroke-width="3"/>
   <circle id="rev" cx="100" cy="100" r="88" pathLength="360" stroke="var(--accent)" stroke-dasharray="36 360" stroke-width="3.8"/>
   ${Array.from({length:41},(_,i)=>'<line x1="181" x2="'+(i%5?178:173)+'" y1="100" y2="100" transform="rotate('+i*6.25+' 100 100)" stroke="#fff" opacity="'+(i%5?.53:.92)+'"/>').join('')}
  </g>
  ${Array.from({length:9},(_,i)=>{
    const a=(145+i*31.25)*Math.PI/180
    return '<text fill="white" opacity=".72" x="'+(100+Math.cos(a)*65)+'" y="'+(103+Math.sin(a)*65)+'" font-size="9" font-weight="600" text-anchor="middle">'+i+'</text>'
   }).join('')}
 </svg><b id="gear">1</b><b id="mph">0</b><small>MPH</small></div>
 <div id="hint"></div><div id="keys"><kbd>T</kbd> Events &nbsp; <kbd>G</kbd> Garage &nbsp; <kbd>M</kbd> Map &nbsp; <kbd>Esc</kbd> Pause</div></section>`
 document.body.append(ui)
 const launchKeys=document.querySelector<HTMLElement>('.launchKeys')!
 const keyboard=launchKeys.innerHTML
 function hints(){
  const touch=matchMedia('(pointer:coarse)').matches
  launchKeys.innerHTML=navigator.getGamepads?.()[0]?
   '<span><kbd>LS</kbd> Steer</span><span><kbd>RT</kbd> Gas</span><span><kbd>LT</kbd> Brake</span><span><kbd>A</kbd> Drift</span><span><kbd>RB</kbd> Boost</span><span><kbd>Y</kbd> Recover</span>':
   touch?'<span>Steer on the left</span><span>Gas & brake on the right</span>':keyboard
 }
 hints()
 addEventListener('gamepadconnected',hints);addEventListener('gamepaddisconnected',hints)
 addEventListener('resize',hints)
 const play=()=>{sound();state.started=true;show('drive');tip(matchMedia('(pointer:coarse)').matches?'Hold Gas to drive':'WASD to drive  ·  Drag to look around  ·  T for races')}
 $('play').onclick=play
 $('options').onclick=()=>show('pause')
 const back=()=>{
  const target=$('resume').dataset.return??(state.started?'drive':'title')
  if(target==='drive'&&prefs.sound)sound()
  show(target)
 }
 $('resume').onclick=back
 const weather=$('weather') as HTMLSelectElement
 weather.value=air.key
 weather.onchange=()=>{air.set(weather.value as Climate);air.save()}
 const quality=$('quality') as HTMLSelectElement
 quality.value=prefs.quality
 quality.onchange=()=>{prefs.qualityChosen=true;applyQuality(quality.value as Quality)}
 for(const name of ['camera','spray','sound'] as const){
  const el=$(name) as HTMLInputElement
  el.checked=prefs[name]
  el.onchange=()=>{
   prefs[name]=el.checked
   if(name==='sound'&&el.checked)sound()
   applyQuality(prefs.quality)
  }
 }
 addEventListener('keydown',e=>{
  if(e.repeat)return
  if(state.screen==='drive'&&e.code==='KeyU'&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
   ;($('sound') as HTMLInputElement).click()
   tip(prefs.sound?'Sound on':'Sound off')
  }
  if(state.screen==='title'&&e.code==='Enter'&&!(e.target instanceof HTMLButtonElement&&$('title').contains(e.target))){e.preventDefault();$('quickPlay').click()}
  else if(e.code==='Escape'){
   if(state.screen==='drive')show('pause')
   else if(state.screen==='pause')back()
  }
 })
 addEventListener('blur',()=>{if(state.screen==='drive'&&!document.body.dataset.online)show('pause')})
 show('title')
}
const gears=transmission()
export function hud(v:number,kind:string,location:string,mode:'electric'|'sport',pedal:number,slip:number){
 $('mph').textContent=String(Math.round(Math.abs(v)*2.23694))
 $('mode').textContent=kind
 $('place').textContent=location
 $('hint').textContent=performance.now()<state.tipUntil?state.tip:''
 const g=gears(performance.now()/1000,v,mode,pedal,slip)
 const rpm=mode==='electric'?Math.min(1,Math.abs(v)/30):g.rpm/7230
 $('gear').textContent=v<-.1?'R':mode==='electric'?'D':String(1+g.gear)
 $('rev').setAttribute('stroke-dasharray',(rpm*250).toFixed(1)+' 360')
 $('rev').style.stroke=rpm>.94?'#ff4a2b':'var(--accent)'
}
