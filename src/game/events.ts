import {raceTour} from '../ui/tour'
import type {RaceLink} from '../online/link'
import {sectors,deltaLabel} from './splits'
import {radar} from '../ui/radar'
import {signedEntrances as entrances} from '../world/stations'
import {timingTower,chargeGauge} from '../ui/tower'
import {pads} from './boost'
import {boostPads} from '../render/boostPads'
import * as T from 'three/webgpu'
import {rounds as courses,coursePath,survey,racePath,type Round as Course,type Survey} from './rounds'
import {modes,type Mode} from './pack'
import {rivals} from '../render/rivals'
import {marshal,paceNotes,recoveryDelay,cutSpeed} from './progress'
import {raceLine} from '../render/raceLine'
import {wrap,direction,launchHeading,timeString,medals,title} from './race'
import type {Sample} from './ghost'
import {recording} from './recording'
import {type Roads,distance} from './places'
import type {Point} from '../world/tiles'
import type {Racer} from '../move/racer'
import type {mapUI} from '../ui/worldMap'
import {show,state,$,tip} from '../ui/settings'
import '../ui/races.css'

function button(label:string,action:()=>void){
 const b=document.createElement('button')
 b.textContent=label;b.onclick=action
 return b
}
export function events(scene:T.Scene,player:Racer,map:ReturnType<typeof mapUI>,traffic:{reset:(path:Point[])=>void,ready:()=>Promise<void>,open:()=>void}){
 const c=player.car,w=c.world,tour=raceTour(w)
 const here=():Point=>[c.position.x,c.position.z]
 const list=$('courseList')
 const menu=button('Race list   ▾',()=>list.hidden=!list.hidden)
 menu.id='races';$('filters').append(menu)
 for(const [i,r] of courses.entries()){
  map.features.races.push([title(r),r.start])
  list.append(button(String(i+1).padStart(2,'0')+'     '+r.name,()=>{map.select(title(r),r.start);list.hidden=true}))
 }
 const panel=document.createElement('section')
 panel.className='sheet';panel.hidden=true;panel.dataset.view='finish'
 panel.innerHTML='<div class="panel"><div class="kicker" id="eventName"></div><h2 id="medal"></h2><strong id="result"></strong><div id="sectors"></div><div id="standings"></div><p id="best"></p><div id="cuts"></div><button class="primary" id="advance">Next event →</button><button class="text" id="again">Retry · R</button><nav><button id="resultsGrid">Race events</button><button id="roam">Free drive</button></nav></div>'
 const strip=document.createElement('aside')
 strip.innerHTML='<div id="nearRace"></div><div id="timing" hidden><div class="done"><strong id="percent"></strong><small id="towards"></small></div><b id="elapsed"></b><div id="remain"></div><div id="completed"><i></i></div><div id="splitNote" hidden></div></div><div id="placing" hidden></div><div id="notes" hidden></div><canvas width="416" height="416" id="guidance" hidden></canvas><div id="count"></div>'
 $('hud').append(strip)
 document.querySelector('main')!.append(panel)
 const quit=button('Leave race',end)
 quit.id='leaveRace';quit.hidden=true;$('resume').after(quit)
 let online:RaceLink|undefined
 let contest:Course|undefined,near:Course|undefined,elapsed=0,track:Sample[]=[],record:Sample[]=[]
 let path:Point[]=[],roads:Roads,next=0,best=Infinity
 let cutUntil=-Infinity
 let pinned=0,padHeld=false,returnUntil=0,freedUntil=-Infinity
 let s:Survey,progress:ReturnType<typeof marshal>,turns:ReturnType<typeof paceNotes>
 const ribbon=raceLine(scene,c)
 const opponents=rivals(scene,c)
 const tower=timingTower($('placing'),opponents)
 const gauge=chargeGauge($('hud'),c.boost)
 let charges:ReturnType<typeof pads>
 const pickUps=boostPads(scene,c)
 let choice:Mode=modes.find(m=>m===localStorage.getItem('lr.opposition'))??'Expert',place=1
 let activeMode=choice
 function choose(mode:Mode){
  choice=mode
  localStorage.setItem('lr.opposition',mode)
 }
 let splits:ReturnType<typeof sectors>,hideSplit=0
 const note=$('splitNote')
 const bar=$('completed').firstElementChild as HTMLElement
 const key=(r:Course)=>'lr.sprint.2.'+r.id
 function storedBest(r:Course){
  try{return JSON.parse(localStorage.getItem(key(r))??'{}')}catch{return {}}
 }
 const {clear,show:ghost}=recording(scene,player)
 function unlock(){
  tour.clear()
  clear();ribbon.hide();opponents.hide();tower.clear();gauge(false);pickUps.hide();c.boost.reset()
  delete $('hud').dataset.racing
  $('notes').hidden=$('guidance').hidden=true
  map.features.locked=false;map.pin()
  $('timing').hidden=quit.hidden=true
  menu.hidden=false
  $('count').textContent=''
 }
 function disconnect(){
  online=undefined;delete document.body.dataset.online
  $('toGrid').hidden=false;($('weather') as HTMLSelectElement).disabled=false
 }
 function release(){
  w.raceBridge=false
  disconnect();traffic.open();contest=undefined;unlock()
 }
 function end(){
  const session=online
  const {x,z}=c.position
  const leaving=w.raceDeck(x,z)
  release()
  if(session){session.close();show('title')}
  else if(leaving){
   // Removing the temporary deck under a car would drop it into the river.
   const [u,v]=x<1300?[1144,-1154]:z< -1050?[1584.8,-1286.18]:[1382.05,-847.07]
   c.position.set(u,leaving.y,v)
   c.angle=x<1300?0:Math.PI/2
   c.clearMotion()
   w.update(c.position,{x:0,z:0})
   show('loading')
   void w.settled().then(()=>{
    c.position.y=w.heightAt(u,v)
    player.restart();player.update(0);show('drive')
   }).catch(()=>{show('title');tip('Could not load the riverbank')})
  }else show('drive')
 }

 async function start(r:Course,link?:RaceLink){
  if(state.screen==='loading'||online&&!link)return
  online=link
  if(link){
   document.body.dataset.online='true'
   $('toGrid').hidden=true;($('weather') as HTMLSelectElement).disabled=true
  }
  $('incoming').textContent=r.name
  $('incoming').closest<HTMLElement>('.transfer')!.style.setProperty('--photo','url(/art/circuit-'+(courses.indexOf(r)+1)+'.jpg)')
  $('startTip').textContent=matchMedia('(pointer:coarse)').matches?'Hold Gas to drive   ·   Collect ϟ for boost':
   navigator.getGamepads?.()[0]?'RT Accelerate   ·   LT Brake   ·   A Drift   ·   RB Boost':
   'WASD or arrows to drive   ·   Space to drift   ·   Shift to boost   ·   Drag to look around'
  tour.clear()
  show('loading');clear();ribbon.hide();opponents.hide();tower.clear();gauge(false);pickUps.hide();c.boost.reset(true)
  w.raceBridge=r.id==='bridge-embankment'
  contest=r;list.hidden=menu.hidden=map.features.locked=true
  const [x,z]=r.start
  try{
   w.expand()
   roads=await map.getRoads()
   roads=roads.surface()
   path=coursePath(roads,r)
   s=survey(racePath(path,r.laps));progress=marshal(s,r.laps);turns=paceNotes(s);charges=pads(s)
   tour.prepare(s,r)
   w.update({x,z},{x:0,z:0})
   await Promise.all([w.settled(),traffic.ready()])
   if(contest!==r||online!==link)return
   c.position.set(x,w.heightAt(x,z),z);c.velocity.setScalar(0);c.vista=0
   c.angle=launchHeading(r,path)
   player.restart();player.update(0)
   traffic.reset(path)
   activeMode=link?'Expert':choice
   const startIndex=await opponents.prepare(s,activeMode,player.wet,link)
   if(link){
    if(link.closed||online!==link)return
    player.restart();player.update(0)
    progress.rewind(startIndex??0)
   }
   $('placing').hidden=activeMode==='Time trial'
   cutUntil=-Infinity
   pinned=0;padHeld=false;returnUntil=freedUntil=-Infinity;elapsed=-3;track=[];next=0
   const stored=storedBest(r)
   note.hidden=true
   splits=sectors(progress.gates.length,r.laps,stored.splits)
   $('sectors').replaceChildren()
   best=stored.time??Infinity;record=stored.track??[]
   map.pin(r.end,path,r.to)
   $('hud').dataset.racing='true'
   $('notes').hidden=$('guidance').hidden=false
   $('nearRace').textContent='';$('timing').hidden=quit.hidden=false
   $('towards').textContent='Progress'
   $('count').textContent=link?'Ready':'3'
   show('drive');tip('')
   opponents.update(s,elapsed,progress.metres)
   if(!tour.begin())link?.gridReady()
  }catch(err){end();tip(String(err))}
 }
 map.features.start=name=>void start(courses.find(r=>title(r)===name)!)
 $('advance').onclick=()=>start(courses[(courses.indexOf(contest!)+1)%courses.length])
 function recover(penalty=false){
  if(!contest||elapsed<0||state.screen!=='drive')return
  if(online&&online.closed)return
  pinned=0;next=0
  const rear=penalty?Math.min(...opponents.group.filter(a=>a.metres>=0).map(a=>a.metres)):Infinity
  if(penalty)returnUntil=elapsed+2.1
  let i=progress.reset(rear)
  for(;i>0;i--){
   const [x,z]=s.at(i)
   if(!w.readyAt({x,z}))break
   if(!c.blocked?.(x,w.heightAt(x,z)+.1,z,2.55,1.35)&&
      !opponents.group.some(a=>Math.hypot(a.x-x,a.z-z)<6))break
  }
  progress.rewind(i)
  splits.rewind(progress.passed)
  note.hidden=true
  while($('sectors').childElementCount>splits.stamps.length)$('sectors').lastElementChild!.remove()
  const [x,z]=s.at(i)
  w.update({x,z},{x:0,z:0})
  c.position.set(x,w.heightAt(x,z),z);c.angle=direction(s.at(i),s.at(i+6))
  player.restart();player.update(0)
  if(!w.readyAt({x,z})){
   show('loading')
   void w.settled().then(()=>{c.position.y=w.heightAt(x,z);player.restart();show('drive')}).catch(()=>{end();tip('Could not load the course')})
  }
 }
 $('again').onclick=$('retryRace').onclick=()=>start(contest!)
 $('roam').onclick=end
 addEventListener('keydown',e=>{
  if(e.repeat)return
  if(e.code==='KeyX')recover()
  if(e.code==='KeyR'&&!online&&contest&&['drive','pause','finish'].includes(state.screen))void start(contest)
  else if(e.code==='KeyF'&&state.screen==='drive'&&!contest&&near)void start(near)
 })
 function finish(r:Course){
  const thresholds=medals(r)
  const award=['Gold','Silver','Bronze','Finished'][thresholds.filter(t=>elapsed>t).length]
  const pb=elapsed<best
  let saved=true
  if(pb){
   best=elapsed
   try{localStorage.setItem(key(r),JSON.stringify({time:elapsed,car:player.design.id,track,splits:splits.stamps}))}
   catch{saved=false}
  }
  const ranks=opponents.group.map(a=>({name:a.name,time:a.time,m:a.metres}))
  ranks.push({name:'You',time:elapsed,m:s.total})
  ranks.sort((a,b)=>(a.time-b.time)||b.m-a.m)
  $('standings').innerHTML=opponents.group.length?ranks.map((a,i)=>'<div class="'+(a.name==='You'?'you':'')+'"><span>'+String(i+1).padStart(2,'0')+'</span><b>'+a.name+'</b><strong>'+(a.time<Infinity?timeString(a.time):Math.max(1,Math.round(s.total-a.m))+' m left')+'</strong></div>').join(''):''
  $('eventName').textContent=r.name+'    /    '+player.design.name;$('medal').textContent=opponents.group.length?place===1?'Victory':place+(['','','nd','rd'][place]||'th')+' place':award
  $('result').textContent=timeString(elapsed)+(opponents.group.length?'  ·  '+award:'')
  $('best').textContent=(pb?'New personal best   ':'Best   ')+timeString(best)+(saved?'':' · Storage full')
  $('cuts').textContent=thresholds.map((t,i)=>['Gold','Silver','Bronze'][i]+'  '+timeString(t)).join('     ')
  unlock();player.restart();show('finish')
 }
 const g=($('guidance') as HTMLCanvasElement).getContext('2d')!
 const mini=radar(g,w.places)
 function guide(r:Course){
  const [x,z]=here(),d=progress.remaining,at=progress.index
  const lap=r.laps>1?'Lap '+progress.lap+' / '+r.laps:r.name
  $('percent').textContent=Math.floor(100*progress.metres/s.total)+'%'
  $('remain').textContent=lap+'   ·   '+(d>999?(d/1000).toFixed(2)+' km':Math.round(d)+' m')+' left'
  bar.style.width=(100*(1-d/s.total))+'%'
  const turn=turns.find(t=>t.at>at+1)
  const join=s.at(progress.rejoin)
  const turnBack=wrap(c.angle-direction([x,z],join))
  const arrow=Math.abs(turnBack)>2.54?'↶':Math.abs(turnBack)<.34?'↑':turnBack<0?'←':'→'
  const note=progress.off?arrow+'   Rejoin in '+(Math.ceil(progress.secondsLeft*10)/10).toFixed(1)+' s':progress.wrong?'Wrong way':pinned>=1.5?'Blocked':''
  const warn=!!note||elapsed<cutUntil
  const hint=matchMedia('(pointer:coarse)').matches?'Recover':navigator.getGamepads?.()[0]?'Y to reset':'X to reset'
  const next=turn&&turn.metres-progress.metres<240?turn:undefined
  $('notes').classList.toggle('missed',warn)
  if(pinned>=1.5)$('remain').textContent=progress.off?note:'Auto recovery in '+Math.ceil(3.5-pinned)+' s'
  $('notes').textContent=pinned>=1.5?'Blocked  ·  '+hint:progress.off?note:elapsed<freedUntil?'Back on course':elapsed<returnUntil?(opponents.group.length?'Off track   ·   Back of grid':'Off track   ·   Reset'):elapsed<cutUntil?'Corner cut   ·   Speed reduced':warn?note+'  ·  '+hint:next?
   (next.bend>0?(next.bend>1?'→':'↗'):(next.bend< -1?'←':'↖'))+'   '+Math.round(next.metres-progress.metres)+' m':
   d<250?'Finish    '+Math.round(d)+' m':'↑    Straight'
  g.clearRect(0,0,416,416);g.save();g.translate(208,248);g.rotate(c.angle);g.scale(1.51,1.51);g.translate(-x,-z)
  g.lineJoin=g.lineCap='round'
  mini.paint(w,x,z)
  g.beginPath()
  for(let i=at;i<=Math.min(s.last,at+310);i++)g.lineTo(...s.at(i))
  g.lineWidth=12;g.strokeStyle='#182635';g.stroke()
  g.lineWidth=7;g.strokeStyle='#50eeff';g.stroke()
  if(progress.off){
   g.beginPath();g.moveTo(x,z);g.lineTo(...join)
   g.setLineDash([5,4]);g.lineWidth=3.5;g.strokeStyle='#ffe67a';g.stroke();g.setLineDash([])
   g.beginPath();g.arc(...join,6,0,Math.PI*2);g.fillStyle='#ffe67a';g.fill()
  }
  for(const a of charges.cells){
   if(a.taken||a.index<at||a.index>at+220)continue
   g.beginPath();g.arc(...a.at,7,0,Math.PI*2);g.fillStyle='#66ffff';g.fill()
   g.lineWidth=2;g.strokeStyle='#084671';g.stroke()
  }
  if(d<187&&d>18)mini.flag(...r.end,c.angle)
  for(const a of opponents.group){
   if(a.metres<0)continue
   g.beginPath();g.arc(a.x,a.z,6,0,Math.PI*2);g.fillStyle='#ff6746';g.fill()
   g.lineWidth=1.5;g.strokeStyle='#241225';g.stroke()
  }
  // Keep a single pin for interchanges with several entrances. Use the
  // closest visible mouth that still leaves the driver arrow readable.
  const stations=new Map<string,{a:number,b:number,d:number}>()
  for(const {name,pt:[a,b]} of entrances){
   const d=(a-x)**2+(b-z)**2
   if(d>160**2||d<23**2||d>=(stations.get(name)?.d??Infinity))continue
   stations.set(name,{a,b,d})
  }
  for(const {a,b} of stations.values()){
   g.save();g.translate(a,b);g.rotate(-c.angle)
   g.fillStyle='#be3042';g.fillRect(-11,-11,22,22)
   g.fillStyle='#fff';g.font='bold 18px Arial';g.textAlign='center';g.fillText('T',0,6)
   g.restore()
  }
  g.restore()
  mini.north(c.angle)
  g.fillStyle='#fff';g.beginPath();g.moveTo(208,222);g.lineTo(226,269);g.lineTo(208,261);g.lineTo(190,269);g.closePath()
  g.strokeStyle='#132332';g.lineWidth=5;g.stroke();g.fill()
 }
 return {flyover:tour.frame,project:tower.project,start,end,release,get online(){return online},recover:()=>recover(),choose,get mode(){return choice},get place(){return place},get pack(){return opponents.group},best:(r:Course)=>storedBest(r).time as number|undefined,get progress(){return progress},get current(){return contest},get elapsed(){return elapsed},tick(dt:number){
  if(!contest){
   if(state.screen==='drive'){
    near=courses.find(r=>distance(r.start,here())<35)
    $('nearRace').textContent=near?'F    '+near.name:''
   }
   return false
  }
  if(online){
   online.paused=state.screen==='pause'
   if(online.paused&&tour.visible()){
    tour.clear()
    online.gridReady()
   }
  }
  if(state.screen!=='drive')return false
  if(tour.visible()){
   if(tour.tick(dt))return true
   online?.gridReady()
  }
  if(online)elapsed=online.elapsed
  else elapsed+=Math.min(dt,5/60)
  const padReset=!!navigator.getGamepads?.()[0]?.buttons[3]?.pressed
  if(padReset&&!padHeld)recover()
  padHeld=padReset
  if(state.screen!=='drive')return true
  pinned=elapsed<0?0:recoveryDelay(pinned,dt,c.speed,c.throttle,player.braking)
  const passed=progress.passed
  const over=elapsed>=0&&progress.update(here(),c.angle,c.speed,Math.min(dt,5/60))
  if(elapsed>=0&&!over&&activeMode!=='Club'){
   const limit=cutSpeed(c.speed,progress.cut,dt)
   if(limit<c.speed){
    cutUntil=elapsed+.86
    c.velocity.multiplyScalar(limit/c.speed)
    c.speed=limit
   }
  }
  // A held accelerator against a barrier should not strand the field.
  // Off-course drivers still receive the full five-second sanction.
  if(!over&&!progress.off&&pinned>=3.5){
   freedUntil=elapsed+1.45
   recover()
   if(state.screen!=='drive')return true
  }
  if(progress.penalty){
   recover(true)
   if(state.screen!=='drive')return true
  }
  if(online){
   const {x,y,z}=c.position
   online.pose={x,y,z,angle:c.angle,speed:c.speed,steer:c.steer,brake:player.braking,
    boost:c.boost.active,metres:progress.metres,index:progress.index,passed:progress.passed,finished:over}
  }
  if(progress.passed>passed){
   const part=splits.cross(progress.passed,elapsed)
   if(part){
    const {index,duration,delta}=part
    const title='S'+(index%3+1)
    note.hidden=false;hideSplit=elapsed+2.4
    note.dataset.pace=!delta?'':delta<0?'fast':'slow'
    note.textContent=title+'   '+timeString(duration)+(delta===undefined?'':'   '+deltaLabel(delta))
    const block=document.createElement('span')
    block.className=note.dataset.pace
    block.innerHTML='<small>'+title+'</small>'+timeString(duration)+(delta===undefined?'':'<em>'+deltaLabel(delta)+'</em>')
    $('sectors').append(block)
   }
  }
  if(elapsed>hideSplit)note.hidden=true
  opponents.update(s,elapsed,progress.metres)
  const gain=elapsed>=0&&charges.collect(progress.index,here(),progress.wrong)?c.boost.add():undefined
  pickUps.show(s,charges,progress.index,elapsed,gain)
  gauge(elapsed>=-.8,elapsed,gain,player.braking)
  place=tower.update(progress.metres,over?elapsed:Infinity,online)
  $('count').textContent=online?.room.phase==='loading'?'Ready':elapsed<0?String(Math.min(3,Math.ceil(-elapsed))):elapsed<.8?'Go':''
  $('elapsed').textContent=timeString(elapsed)
  if(performance.now()>next){guide(contest);ribbon.show(s,progress);next=performance.now()+66}
  if(elapsed<0)return true
  if(activeMode==='Time trial')ghost(record,elapsed)

  if(over||!track.length||elapsed-track.at(-1)![0]>=.1){
   const {x,y,z}=c.position
   track.push([elapsed,+x.toFixed(2),+y.toFixed(2),+z.toFixed(2),+c.angle.toFixed(4),player.mode])
  }
  if(over&&online){
   unlock();player.restart();show('raceResults')
  }else if(over)finish(contest)
  return false
 }}
}
