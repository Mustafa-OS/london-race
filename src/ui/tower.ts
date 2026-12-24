import type {RaceLink} from '../online/link'
import {Vector3,type Camera} from 'three/webgpu'
import {lineup,type Pack} from '../game/pack'
import type {rivals} from '../render/rivals'
import {capacity,type Boost} from '../game/boost'

type Score={paused?:boolean,k:number,name:string,time:number,metres:number}
export function classification(pack:Pack,playerMetres:number,playerTime=Infinity){
 const rows:Score[]=[...pack,{k:-1,name:'You',metres:playerMetres,time:playerTime}]
 return rows.sort((a,b)=>a.time-b.time||b.metres-a.metres||a.k-b.k)
}

// Keep the slot used by the 3D labels separate from the stable driver ID.
// An equal-distance tie must be resolved identically for every viewer.
export function sharedOrder(pack:Pack,points:number,online:Pick<RaceLink,'id'|'room'>){
 let k=0
 return online.room.drivers.map(d=>{
  const self=d.id===online.id
  const slot=self?-1:k++
  const start=self?points:pack[slot].metres
  const metres=d.out&&d.time===undefined?-1:d.score??start
  return {k:slot,paused:d.pose?.paused,id:d.id,metres,name:self?'You':d.name,time:d.time??Infinity}
 }).sort((a,b)=>a.time-b.time||b.metres-a.metres||a.id-b.id)
}

export function timingTower(host:HTMLElement,opponents:ReturnType<typeof rivals>){
 const layer=document.createElement('div')
 layer.id='driverTags'
 host.innerHTML='<div class="leader"><em>Position</em><b id="position">8</b><span>/8</span></div><ol id="order"></ol>'
 host.after(layer)
 const list=host.querySelector('ol')!,current=host.querySelector('b')!
 const rows=[...lineup,null].map((d,i)=>{
  const row=document.createElement('li')
  row.innerHTML='<strong></strong><i></i><b></b><span></span>'
  row.children[0].textContent=String(i+1).padStart(2,'0')
  list.append(row)
  const label=document.createElement('div')
  label.hidden=true;label.innerHTML='<b></b><span></span>'
  if(d)layer.append(label)
  return {row,label,driver:-2}
 })
 const v=new Vector3()
 let next=0
 function update(points:number,time:number,online?:RaceLink){
  const pack=opponents.group
  if(!pack.length)return 1
  const order=online?sharedOrder(pack,points,online):classification(pack,points,time)
  const pos=1+order.findIndex(a=>a.k===-1)
  if(online)points=order[pos-1].metres
  if(next>performance.now())return pos
  next=performance.now()+85
  current.textContent=String(pos)
  current.nextElementSibling!.textContent='/'+order.length
  list.style.height='calc('+order.length+' * var(--row))'
  for(const [i,r] of rows.entries())r.row.hidden=i>=order.length
  for(const [index,a] of order.entries()){
   const self=a.k<0
   // The rows are fixed rank slots. Move names and paint chips together
   // so consecutive passes can never animate through each other's text.
   const slot=rows[index],row=slot.row
   if(slot.driver!==a.k){
    slot.driver=a.k
    row.classList.toggle('local',self)
    row.children[2].textContent=a.name
    if(self)row.style.removeProperty('--livery')
    else{
     row.style.setProperty('--livery','#'+opponents.paint(a.k))
     const label=rows[a.k].label
     label.children[0].textContent=String(index+1).padStart(2,'0')
     label.children[1].textContent=a.name
    }
   }
   const d=a.metres-points
   const gap=self?'':a.metres<0?'Left':a.time<Infinity?'Finished':a.paused?'Paused':Math.abs(d)<.5?'Level':(d>0?'+':'−')+Math.round(Math.abs(d))+' m'
   if(row.lastChild!.textContent!==gap)row.lastChild!.textContent=gap
  }
  return pos
 }
 const occupied:{x:number,y:number}[]=[]
 function project(camera:Camera){
  layer.hidden=host.hidden
  if(host.hidden)return
  occupied.length=0
  for(let k=0;k<opponents.group.length;k++){
   const anchor=opponents.anchor(k),label=rows[k].label
   label.hidden=true
   if(!anchor)continue
   const d=camera.position.distanceTo(anchor)
   if(d>83||d<4)continue
   v.copy(anchor).project(camera)
   if(v.z<0||v.z>1||Math.abs(v.x)>.943||v.y>.67||v.y<-.65)continue
   const x=(v.x+1)*innerWidth*.5
   let y=(1-v.y)*innerHeight*.5
   const w=Math.min(124,innerWidth*.126)
   const h=Math.max(23,Math.min(37,innerWidth*.021))
   const initial=y
   for(let n=0;n<3&&occupied.some(p=>Math.abs(p.x-x)<w&&Math.abs(p.y-y)<h);n++)y-=h
   // Reserve the timing panel after stacking. Lifting a second name
   // above another car can otherwise move it into the bottom two rows.
   if(x+w*.5>innerWidth*(innerWidth<600?.68:.79)&&y-h<innerHeight*.41)continue
   if(x-w*.5<innerWidth*.27&&y-h<innerHeight*.2)continue
   if(y-h<innerHeight*(innerHeight<510?.35:.225)&&Math.abs(x-innerWidth*.5)<innerWidth*.114)continue
   if(y<innerHeight*.14||initial-y>2.1*h)continue
   occupied.push({x,y})
   label.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0) translate(-50%,-100%) scale('+Math.min(1,1.14-d*.0052)+')'
   label.style.opacity=String(Math.min(1,(83-d)/21,(d-4)/3))
   label.hidden=false
  }
 }
 function clear(){next=0;layer.hidden=true;host.hidden=true;for(const r of rows){r.driver=-2;r.label.hidden=true}}
 return {update,project,clear}
}

export function chargeGauge(hud:HTMLElement,b:Boost){
 const meter=document.createElement('div')
 meter.id='boost';meter.hidden=true
 meter.innerHTML='<i aria-hidden="true">ϟ</i><strong>Boost</strong><span></span><div><u></u></div>'
 hud.append(meter)
 const caption=meter.querySelector('strong')!
 let until=-Infinity
 const touch=matchMedia('(pointer:coarse)')
 const gauge=meter.querySelector('div')!
 gauge.setAttribute('role','meter');gauge.setAttribute('aria-label','Boost seconds')
 gauge.setAttribute('aria-valuemin','0');gauge.setAttribute('aria-valuemax',String(capacity))
 const label=meter.querySelector('span')!,bar=meter.querySelector('u')!
 return (visible:boolean,elapsed=0,gain?:number,braking=false)=>{
  meter.hidden=!visible
  if(!visible){until=-Infinity;return}
  if(gain!==undefined){
   until=elapsed+1.1
   caption.textContent=gain<.05?'Full':'+'+gain.toFixed(1)+' s'
   meter.classList.add('charged')
  }else if(elapsed>until&&until!==Infinity){
   until=Infinity;caption.textContent='Boost';meter.classList.remove('charged')
  }
  const state=b.active?'active':b.charge>0?'ready':'empty'
  if(state!==meter.dataset.mode)meter.dataset.mode=state
  const time=(Math.ceil(b.charge*10)/10).toFixed(1)
  if(gauge.getAttribute('aria-valuenow')!==time)gauge.setAttribute('aria-valuenow',time)
  const message=state==='active'?time+' s':state==='ready'?braking?'Release brake':
   touch.matches?'Hold boost':navigator.getGamepads?.()[0]?'Hold RB':'Hold Shift':'Collect ϟ'
  if(label.textContent!==message)label.textContent=message
  bar.style.transform='scaleX('+b.charge/capacity+')'
 }
}
