import {applyQuality,qualities,prefs,type Quality} from '../render/quality'
import {sound} from './audio'
import './style.css'
export const $=(id:string)=>document.getElementById(id)!
export const state={screen:'title',started:false,tip:'',tipUntil:0}
export function tip(msg:string){
 state.tip=msg;state.tipUntil=performance.now()+3100
}
export function show(screen:string){
 state.screen=screen
 document.body.dataset.screen=screen
 for(const item of document.querySelectorAll<HTMLElement>('[data-view]'))item.hidden=item.dataset.view!==screen
}
export function settings(){
 const ui=document.createElement('main')
 ui.innerHTML=`
 <section id="title" data-view="title">
 <div class="hero">
 <div class="kicker"><span class="bars"></span> Central London &nbsp; / &nbsp; 01</div>
 <h1>London<br><em>Race</em></h1>
 <button id="competition" class="primary">Race events <span>⟶</span></button>
 <div class="navline"><button id="play">Free drive</button><button id="collection">Garage</button>
 <button id="options">Settings</button></div>
 </div><div class="signature">51°30′ N &nbsp; / &nbsp; 00°07′ W</div>
 <button id="featured"><small>Selected car</small><b></b><span>↗</span></button>
 </section>
 <section id="pause" class="sheet" data-view="pause">
 <div class="panel"><div class="kicker"><span class="bars"></span>London Race</div>
 <h2>Settings</h2><label>Quality <select id="quality">${qualities.map(q=>'<option>'+q+'</option>').join('')}</select></label>
 ${(['sound','spray','camera'] as const).map((k,i)=>'<label>'+['Sound','Tyre spray','Speed camera effect'][i]+' <input type="checkbox" id="'+k+'"></label>').join('')}
 <p>WASD or arrows to drive · Space to drift<br>Q and C to look sideways · Hold V to look back<br>G for garage · M for map · T for tracks<br>F near a race start · R to retry · Esc to pause<br>Gamepad steering and triggers supported</p>
 <details><summary>Credits</summary><p>Map © OpenStreetMap contributors, ODbL. Contains Environment Agency data © Environment Agency and/or database right, OGL v3.0. Poly Haven CC0 sky by Greg Zaal and Jarod Guest, surfaces by Rob Tuytel, Charlotte Baglioni and Dario Barresi, tree by Rico Cilliers. Planned with Claude, built with Codex.</p></details>
 <button class="primary" id="resume">Back</button><button id="toGrid">Race events</button><button id="tune">Garage</button>
 </div></section>
 <section id="hud" data-view="drive">
 <div id="location"><small id="mode"></small><strong id="place"></strong></div>
 <div id="speed"><b id="mph">0</b> MPH<div><i id="rev"></i></div></div>
 <div id="hint"></div><div id="keys"><kbd>T</kbd> Events &nbsp; <kbd>G</kbd> Garage &nbsp; <kbd>M</kbd> Map &nbsp; <kbd>Esc</kbd> Pause</div></section>`
 document.body.append(ui)
 const play=()=>{sound();state.started=true;show('drive');tip('WASD to drive  ·  Space to drift  ·  M for races')}
 $('play').onclick=play
 $('options').onclick=()=>show('pause')
 const back=()=>show(state.started?'drive':'title')
 $('resume').onclick=back
 const quality=$('quality') as HTMLSelectElement
 quality.value=prefs.quality
 quality.onchange=()=>applyQuality(quality.value as Quality)
 for(const name of ['camera','spray','sound'] as const){
  const el=$(name) as HTMLInputElement
  el.checked=prefs[name]
  el.onchange=()=>{prefs[name]=el.checked;applyQuality(prefs.quality)}
 }
 addEventListener('keydown',e=>{
  if(e.repeat)return
  if(state.screen==='title'&&e.code==='Enter'&&!(e.target instanceof HTMLButtonElement))$('competition').click()
  else if(e.code==='Escape'){
   if(state.screen==='drive')show('pause')
   else if(state.screen==='pause')back()
  }
 })
 addEventListener('blur',()=>{if(state.screen==='drive')show('pause')})
 show('title')
}
export function hud(v:number,kind:string,location:string){
 $('mph').textContent=String(Math.round(Math.abs(v)*2.23694))
 $('mode').textContent=kind
 $('place').textContent=location
 $('hint').textContent=performance.now()<state.tipUntil?state.tip:''
 $('rev').style.width=Math.abs(v)*100/30+'%'
}
