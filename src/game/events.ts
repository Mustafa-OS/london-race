import * as T from 'three/webgpu'
import {courses,finished,direction,timeString,medals,title,type Course} from './race'
import {replay,type Sample} from './ghost'
import {type Roads,distance} from './places'
import type {Point} from '../world/tiles'
import type {Player} from '../move/drive'
import type {Mode} from '../move/options'
import type {mapUI} from '../ui/worldMap'
import type {tube} from './tube'
import {show,state,$,tip} from '../ui/settings'
import '../ui/races.css'

function button(label:string,action:()=>void){
 const b=document.createElement('button')
 b.textContent=label;b.onclick=action
 return b
}
export function events(scene:T.Scene,player:Player,map:ReturnType<typeof mapUI>,rail:ReturnType<typeof tube>,bus:{reset:()=>void}){
 const c=player.car,w=c.world
 const here=():Point=>[c.position.x,c.position.z]
 const list=$('courseList')
 const menu=button('Race list   ▾',()=>list.hidden=!list.hidden)
 menu.id='races';$('filters').append(menu)
 for(const [i,r] of courses.entries()){
  map.features.races.push([title(r),r.start])
  list.append(button('0'+(i+1)+'     '+title(r),()=>{map.select(title(r),r.start);list.hidden=true}))
 }
 const panel=document.createElement('section')
 panel.className='sheet';panel.hidden=true;panel.dataset.view='finish'
 panel.innerHTML='<div class="panel"><div class="kicker" id="eventName"></div><h2 id="medal"></h2><strong id="result"></strong><p id="best"></p><div id="cuts"></div><button class="primary" id="again">Again · R</button><button class="text" id="roam">Free roam</button></div>'
 const strip=document.createElement('aside')
 strip.innerHTML='<div id="nearRace"></div><div id="timing" hidden><small id="towards"></small><b id="elapsed"></b><div id="remain"></div><canvas width="208" height="172" id="guidance"></canvas></div><div id="count"></div>'
 $('hud').append(strip)
 document.querySelector('main')!.append(panel)
 const quit=button('Leave race',end)
 quit.hidden=true;$('resume').after(quit)
 let contest:Course|undefined,near:Course|undefined,elapsed=0,track:Sample[]=[],record:Sample[]=[]
 let path:Point[]=[],roads:Roads,at=0,next=0,mode:Mode='hatch',best=Infinity
 const ghosts=new Map<Mode,T.Group>()
 const tint=new T.MeshBasicMaterial({color:0x86e4ff,transparent:true,opacity:.24,depthWrite:false})
 const clear=()=>ghosts.forEach(o=>o.visible=false)
 function ghost(){
  clear()
  if(!record.length)return
  const {done,sample:[,x,y,z,angle,k]}=replay(record,elapsed)
  if(done||distance(here(),[x,z])<2)return
  if(!ghosts.has(k)){
   const model=player.rigs[k].root.clone()
   model.traverse(o=>{
    if(o instanceof T.Mesh){
     if(o.geometry instanceof T.PlaneGeometry)o.visible=false
     o.material=tint;o.castShadow=false
    }
    if(o instanceof T.Sprite)o.visible=false
   })
   ghosts.set(k,model);scene.add(model)
  }
  const m=ghosts.get(k)!
  m.visible=true;m.position.set(x,y,z);m.rotation.y=angle
 }
 function unlock(){
  clear();map.features.locked=false;map.pin()
  $('timing').hidden=quit.hidden=true
  menu.hidden=false
  $('count').textContent=''
 }
 function end(){
  contest=undefined;unlock();show('drive')
 }
 const key=(r:Course)=>'lr.race.1.'+r.from
 async function start(r:Course,retry=false){
  if(state.screen==='loading')return
  if(!retry)mode=player.mode==='boat'?'hatch':player.mode
  show('loading');clear();rail.reset()
  contest=r;list.hidden=menu.hidden=map.features.locked=true
  const [x,z]=r.start
  try{
   w.update({x,z},{x:0,z:0})
   ;[roads]=await Promise.all([map.getRoads(),w.settled()])
   path=roads.route(r.start,r.end)
   const ahead=path.find(p=>distance(p,r.start)>7)??r.end
   c.position.set(x,w.heightAt(x,z),z);c.velocity.setScalar(0);c.vista=0
   c.angle=direction(r.start,ahead)
   player.use(mode);player.update(0)
   bus.reset();rail.reset();elapsed=-3;track=[];at=next=0
   const stored=JSON.parse(localStorage.getItem(key(r))??'{}')
   best=stored.time??Infinity;record=stored.track??[]
   map.pin(r.end)
   $('nearRace').textContent='';$('timing').hidden=quit.hidden=false
   $('towards').textContent='Finish  /  '+r.to
   $('count').textContent='3'
   show('drive');tip('Gold  '+timeString(medals(r)[0])+'   ·   R to restart')
  }catch(err){end();tip(String(err))}
 }
 map.features.start=name=>void start(courses.find(r=>title(r)===name)!)
 $('again').onclick=()=>start(contest!,true)
 $('roam').onclick=end
 addEventListener('keydown',e=>{
  if(contest&&elapsed<0&&e.code==='KeyE')e.stopImmediatePropagation()
 },true)
 addEventListener('keydown',e=>{
  if(e.repeat)return
  if(e.code==='KeyR'&&contest&&state.screen!=='loading')void start(contest,true)
  else if(e.code==='KeyF'&&state.screen==='drive'&&!contest&&near)void start(near)
 })
 function finish(r:Course){
  const thresholds=medals(r)
  const award=['Gold','Silver','Bronze','Finished'][thresholds.filter(t=>elapsed>t).length]
  const pb=elapsed<best
  let saved=true
  if(pb){
   best=elapsed
   try{localStorage.setItem(key(r),JSON.stringify({time:elapsed,track}))}
   catch{saved=false}
  }
  $('eventName').textContent=title(r);$('medal').textContent=award
  $('result').textContent=timeString(elapsed)
  $('best').textContent=(pb?'Personal best   ':'Best   ')+timeString(best)+(saved?'':' · Storage full')
  $('cuts').textContent=thresholds.map((t,i)=>['Gold','Silver','Bronze'][i]+'  '+timeString(t)).join('     ')
  c.speed=0;unlock();show('finish')
 }
 const g=($('guidance') as HTMLCanvasElement).getContext('2d')!
 function guide(r:Course){
  const [x,z]=here()
  const d=distance(here(),r.end)
  $('remain').textContent=(d>999?(d/1000).toFixed(2)+' km':Math.round(d)+' m')+'   ·   as the crow flies'
  if(!path.length)return
  let best=Infinity,idx=0
  path.forEach((p,i)=>{const delta=distance(here(),p);if(delta<best){best=delta;idx=i}})
  if(best>58&&player.mode!=='boat'){path=roads.route(here(),r.end);idx=0}
  at=idx
  g.clearRect(0,0,208,172);g.save();g.translate(104,119);g.rotate(c.angle);g.scale(.65,.65);g.translate(-x,-z)
  const draw=(points:Point[],col:string,width:number)=>{
   g.beginPath();points.forEach(p=>g.lineTo(...p));g.strokeStyle=col;g.lineWidth=width;g.stroke()
  }
  for(const tile of w.loaded.values())for(const seg of tile.roads){
   const [a,b,u,v,width,k]=seg
   if(k<0||k>1||Math.abs(a-x)>280||Math.abs(b-z)>280)continue
   draw([[a,b],[u,v]],'#606778',width*2)
  }
  draw(path.slice(Math.max(0,at-1)),'#ff693f',6)
  g.restore();g.fillStyle='#fff';g.beginPath();g.moveTo(104,108);g.lineTo(112,128);g.lineTo(104,124);g.lineTo(96,128);g.fill()
 }
 return {get current(){return contest},get elapsed(){return elapsed},tick(dt:number){
  if(!contest){
   if(state.screen==='drive'){
    near=courses.find(r=>distance(r.start,here())<35)
    $('nearRace').textContent=near?'F    Race to '+near.to:''
   }
   return false
  }
  if(['pause','finish','loading'].includes(state.screen))return false
  elapsed+=dt
  $('count').textContent=elapsed<0?String(Math.ceil(-elapsed)):elapsed<.8?'Go':''
  $('elapsed').textContent=timeString(elapsed)
  if(performance.now()>next){guide(contest);next=performance.now()+110}
  if(elapsed<0)return true
  ghost()
  const over=state.screen==='drive'&&finished(contest,here())
  if(over||!track.length||elapsed-track.at(-1)![0]>=.1){
   const {x,y,z}=c.position
   track.push([elapsed,+x.toFixed(2),+y.toFixed(2),+z.toFixed(2),+c.angle.toFixed(4),player.mode])
  }
  if(over)finish(contest)
  return false
 }}
}
